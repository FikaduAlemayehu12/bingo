import bcrypt from 'bcrypt';
import { query } from '../lib/db.js';
import { randomUUID } from 'crypto';
import { generateAccessToken, generateRefreshToken, TokenPayload, verifyRefreshToken } from '../lib/auth.js';
import { createAuditLog, getClientInfo } from './audit/auditLogger.js';
import { Request } from 'express';

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  phone?: string;
  roleId?: string;
  isSuperAdmin?: boolean;
  initialBalance?: number;
}

export interface LoginInput {
  username: string;
  password: string;
}

export async function findUserByUsername(username: string) {
  console.log('Searching for user by username:', `"${username}"`);
  const result = await query(
    `SELECT u.*, r.name as role_name, r.permissions
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.username = ? AND u.is_active = 1`,
    [username]
  );
  return result.rows[0];
}

export async function findUserById(id: string) {
  const result = await query(
    `SELECT u.*, r.name as role_name, r.permissions
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     WHERE u.id = ?`,
    [id]
  );
  return result.rows[0];
}

export async function login(input: LoginInput, req: Request) {
  const user = await findUserByUsername(input.username);

  if (!user) {
    return { error: 'Invalid credentials' };
  }

  const validPassword = await bcrypt.compare(input.password, user.password_hash);

  if (!validPassword) {
    const clientInfo = getClientInfo(req);
    await createAuditLog({
      userId: user.id,
      action: 'user.login',
      resourceType: 'user',
      resourceId: user.id,
      details: { success: false, reason: 'invalid_password' },
      ...clientInfo,
    });
    return { error: 'Invalid credentials' };
  }

  const payload: TokenPayload = {
    userId: user.id,
    username: user.username,
    roleId: user.role_id,
    permissions: user.permissions || [],
    isSuperAdmin: user.is_super_admin,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const refreshTokenId = randomUUID();
  await query(
    `INSERT INTO refresh_tokens (id, user_id, token, expires_at)
     VALUES (?, ?, ?, datetime('now', '+7 days'))`,
    [refreshTokenId, user.id, refreshToken]
  );

  await query(
    `UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [user.id]
  );

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId: user.id,
    action: 'user.login',
    resourceType: 'user',
    resourceId: user.id,
    details: { success: true },
    ...clientInfo,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role_name,
      isSuperAdmin: user.is_super_admin,
    },
  };
}

export async function refresh(refreshToken: string) {
  try {
    const payload = verifyRefreshToken(refreshToken);
    const user = await findUserById(payload.userId);

    if (!user) {
      return { error: 'User not found' };
    }

    const newPayload: TokenPayload = {
      userId: user.id,
      username: user.username,
      roleId: user.role_id,
      permissions: user.permissions || [],
      isSuperAdmin: user.is_super_admin,
    };

    const newAccessToken = generateAccessToken(newPayload);
    const newRefreshToken = generateRefreshToken(newPayload);

    await query(
      `DELETE FROM refresh_tokens WHERE token = ?`,
      [refreshToken]
    );

    const newRefreshTokenId = randomUUID();
    await query(
      `INSERT INTO refresh_tokens (id, user_id, token, expires_at)
       VALUES (?, ?, ?, datetime('now', '+7 days'))`,
      [newRefreshTokenId, user.id, newRefreshToken]
    );

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  } catch {
    return { error: 'Invalid refresh token' };
  }
}

export async function createUser(input: CreateUserInput) {
  const id = randomUUID();
  const passwordHash = await bcrypt.hash(input.password, 10);

  const result = await query(
    `INSERT INTO users (id, username, email, password_hash, phone, role_id, is_super_admin, balance)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     RETURNING id, username, email, is_active, balance`,
    [
      id,
      input.username,
      input.email,
      passwordHash,
      input.phone || null,
      input.roleId || null,
      input.isSuperAdmin ? 1 : 0,
      input.initialBalance || 0,
    ]
  );

  return result.rows[0];
}

export async function resetPassword(userId: string, newPassword: string) {
  const newHash = await bcrypt.hash(newPassword, 10);
  await query(`UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [newHash, userId]);
  return { success: true };
}

export async function getAllUsers() {
  const result = await query(
    `SELECT u.id, u.username, u.email, u.phone, u.is_active, u.is_super_admin, u.balance, u.last_login_at, u.created_at, r.name as role
     FROM users u
     LEFT JOIN roles r ON u.role_id = r.id
     ORDER BY u.created_at DESC`
  );
  return result.rows;
}

export async function updateUser(id: string, data: Partial<CreateUserInput> & { is_active?: boolean }) {
  const updates: string[] = [];
  const values: unknown[] = [];

  if (data.email) {
    updates.push(`email = ?`);
    values.push(data.email);
  }
  if (data.phone) {
    updates.push(`phone = ?`);
    values.push(data.phone);
  }
  if (data.roleId) {
    updates.push(`role_id = ?`);
    values.push(data.roleId);
  }
  if (data.password) {
    updates.push(`password_hash = ?`);
    values.push(await bcrypt.hash(data.password, 10));
  }
  if (data.is_active !== undefined) {
    updates.push(`is_active = ?`);
    values.push(data.is_active ? 1 : 0);
  }

  if (updates.length === 0) {
    throw new Error('No fields to update');
  }

  updates.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(id);

  const result = await query(
    `UPDATE users SET ${updates.join(', ')} WHERE id = ? RETURNING id, username, email, is_active`,
    values
  );

  return result.rows[0];
}

export async function deleteUser(id: string) {
  await query(`DELETE FROM users WHERE id = ?`, [id]);
}

export async function changePassword(userId: string, oldPassword: string, newPassword: string) {
  const userQuery = await query(`SELECT password_hash FROM users WHERE id = ?`, [userId]);
  if (userQuery.rows.length === 0) throw new Error('User not found');

  const validPassword = await bcrypt.compare(oldPassword, userQuery.rows[0].password_hash);
  if (!validPassword) throw new Error('Invalid current password');

  const newHash = await bcrypt.hash(newPassword, 10);
  await query(`UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`, [newHash, userId]);
  return { success: true };
}

export async function getUserStats(userId: string) {
  const userQuery = await query(`SELECT balance FROM users WHERE id = ?`, [userId]);
  if (userQuery.rows.length === 0) throw new Error('User not found');
  const balance = parseFloat(userQuery.rows[0].balance || '0');

  const wonQuery = await query(`SELECT COALESCE(SUM(amount), 0) as total_won FROM payout_transactions WHERE user_id = ? AND status = 'completed'`, [userId]);
  const totalWon = parseFloat(wonQuery.rows[0].total_won);

  const spentQuery = await query(`SELECT COALESCE(SUM(COALESCE(json_extract(config, '$.cardCost'), 0)), 0) as total_spent FROM games WHERE created_by = ?`, [userId]);
  const totalSpent = parseFloat(spentQuery.rows[0].total_spent);

  return { balance, totalWon, totalSpent };
}

export async function applyRefillCode(userId: string, code: string) {
  const codeResult = await query(`SELECT * FROM refill_codes WHERE code = ? AND status = 'pending'`, [code]);
  if (codeResult.rows.length === 0) {
    throw new Error('Invalid or already redeemed code');
  }

  const refillCode = codeResult.rows[0];

  await query('BEGIN');
  try {
    const updateResult = await query(
      `UPDATE refill_codes SET status = 'redeemed', redeemed_by = ?, redeemed_at = CURRENT_TIMESTAMP WHERE id = ? AND status = 'pending' RETURNING id`,
      [userId, refillCode.id]
    );

    if (updateResult.rows.length === 0) {
      throw new Error('Code was redeemed concurrently');
    }

    await query(
      `UPDATE users SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      [refillCode.amount, userId]
    );

    await query('COMMIT');
    return { success: true, amount: refillCode.amount };
  } catch (err) {
    await query('ROLLBACK');
    throw err;
  }
}

export async function addBalance(userId: string, amount: number) {
  if (amount <= 0) throw new Error('Amount must be positive');
  
  const userResult = await query(`SELECT id FROM users WHERE id = ?`, [userId]);
  if (userResult.rows.length === 0) {
    throw new Error('User not found');
  }

  const result = await query(
    `UPDATE users SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE id = ? RETURNING balance`,
    [amount, userId]
  );
  
  return { success: true, newBalance: result.rows[0].balance };
}
export async function getAllRoles() {
  const result = await query(`SELECT id, name, description FROM roles ORDER BY name`);
  return result.rows;
}
