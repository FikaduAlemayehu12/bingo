import { query } from '../lib/db.js';
import { randomUUID } from 'crypto';
import { createAuditLog, getClientInfo } from './audit/auditLogger.js';
import { Request } from 'express';

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 12; i++) {
    if (i > 0 && i % 4 === 0) code += '-';
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export interface PayoutCode {
  id: string;
  game_id: string;
  code: string;
  amount: number;
  status: string;
  redeemed_by: string | null;
  redeemed_at: Date | null;
  expires_at: Date | null;
  created_by: string;
  created_at: Date;
}

export async function createPayoutCodes(
  gameId: string,
  count: number,
  amount: number,
  userId: string,
  expiresAt?: Date
) {
  const codes: string[] = [];
  
  for (let i = 0; i < count; i++) {
    const code = generateCode();
    codes.push(code);
  }

  const values: unknown[] = [];
  const placeholders: string[] = [];
  
  codes.forEach((code, idx) => {
    const offset = idx * 6;
    placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4}, $${offset + 5}, $${offset + 6})`);
    values.push(randomUUID(), gameId, code, amount, userId, expiresAt || null);
  });

  const result = await query(
    `INSERT INTO payout_codes (id, game_id, code, amount, created_by, expires_at)
     VALUES ${placeholders.join(', ')}
     RETURNING id, code, amount, status, created_at`,
    values
  );

  return result.rows;
}

export async function redeemPayoutCode(code: string, userId: string, req: Request) {
  const codeResult = await query(
    `SELECT pc.*, g.status as game_status
     FROM payout_codes pc
     JOIN games g ON pc.game_id = g.id
     WHERE pc.code = $1`,
    [code]
  );

  if (codeResult.rows.length === 0) {
    return { error: 'Code not found' };
  }

  const payoutCode = codeResult.rows[0] as PayoutCode & { game_status: string };

  if (payoutCode.status !== 'pending') {
    return { error: 'Code already redeemed or expired' };
  }

  if (payoutCode.game_status !== 'active') {
    return { error: 'Game is not active' };
  }

  if (payoutCode.expires_at && new Date(payoutCode.expires_at) < new Date()) {
    return { error: 'Code has expired' };
  }

  await query(
    `UPDATE payout_codes 
     SET status = 'redeemed', redeemed_by = $1, redeemed_at = NOW()
     WHERE id = $2`,
    [userId, payoutCode.id]
  );

  await query(
    `INSERT INTO payout_transactions (id, code_id, user_id, amount, status)
     VALUES ($1, $2, $3, $4, 'completed')`,
    [randomUUID(), payoutCode.id, userId, payoutCode.amount]
  );

  const clientInfo = getClientInfo(req);
  await createAuditLog({
    userId,
    action: 'payout_code.redeem',
    resourceType: 'payout_code',
    resourceId: payoutCode.id,
    details: { amount: payoutCode.amount },
    ...clientInfo,
  });

  return {
    success: true,
    amount: payoutCode.amount,
    message: 'Code redeemed successfully'
  };
}

export async function getPayoutCodes(gameId: string, status?: string) {
  let sql = `SELECT * FROM payout_codes WHERE game_id = $1`;
  const params: unknown[] = [gameId];

  if (status) {
    sql += ` AND status = $2`;
    params.push(status);
  }

  sql += ` ORDER BY created_at DESC`;

  const result = await query(sql, params);
  return result.rows;
}

export async function validateCode(code: string) {
  const result = await query(
    `SELECT id, code, status, amount FROM payout_codes WHERE code = $1`,
    [code]
  );

  if (result.rows.length === 0) {
    return { valid: false, error: 'Code not found' };
  }

  const payoutCode = result.rows[0];

  return {
    valid: payoutCode.status === 'pending',
    status: payoutCode.status,
    amount: payoutCode.amount,
  };
}

export async function createRefillCodes(
  count: number,
  amount: number,
  userId: string
) {
  const codes: string[] = [];
  
  for (let i = 0; i < count; i++) {
    const code = generateCode();
    codes.push(code);
  }

  const values: unknown[] = [];
  const placeholders: string[] = [];
  
  codes.forEach((code, idx) => {
    const offset = idx * 4;
    placeholders.push(`($${offset + 1}, $${offset + 2}, $${offset + 3}, $${offset + 4})`);
    values.push(randomUUID(), code, amount, userId);
  });

  const result = await query(
    `INSERT INTO refill_codes (id, code, amount, created_by)
     VALUES ${placeholders.join(', ')}
     RETURNING id, code, amount, status, created_at`,
    values
  );

  return result.rows;
}