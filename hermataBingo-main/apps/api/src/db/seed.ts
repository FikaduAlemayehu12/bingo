import { query } from '../lib/db.js';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import { randomUUID } from 'crypto';

dotenv.config();

const ROLES = {
  SUPER_ADMIN: {
    name: 'super_admin',
    description: 'Full system access',
    permissions: [
      'users.manage',
      'users.read',
      'roles.manage',
      'roles.read',
      'games.create',
      'games.manage',
      'games.control',
      'games.read',
      'payouts.create',
      'payouts.process',
      'payouts.read',
      'audit.read_all',
      'audit.export',
    ],
  },
  PAYER_ADMIN: {
    name: 'payer_admin',
    description: 'Game operator with scoped access',
    permissions: [
      'games.create',
      'games.control',
      'games.read',
      'games.read_scoped',
      'payouts.create',
      'payouts.process',
      'payouts.read',
      'audit.read_scoped',
    ],
  },
};

async function seed() {
  try {
    console.log('Seeding SQLite database...');

    // 1. Seed Roles
    const adminRoleId = '1e7dd247-8376-4e35-ba40-05221fcec575';
    await query(
      `INSERT INTO roles (id, name, description, permissions)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (name) DO UPDATE SET description = $3, permissions = $4`,
      [adminRoleId, ROLES.SUPER_ADMIN.name, ROLES.SUPER_ADMIN.description, JSON.stringify(ROLES.SUPER_ADMIN.permissions), ROLES.SUPER_ADMIN.description, JSON.stringify(ROLES.SUPER_ADMIN.permissions)]
    );

    const payerRoleId = 'caaecfb4-19f9-4a42-bc73-496548f093bd';
    await query(
      `INSERT INTO roles (id, name, description, permissions)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (name) DO UPDATE SET description = $3, permissions = $4`,
      [payerRoleId, ROLES.PAYER_ADMIN.name, ROLES.PAYER_ADMIN.description, JSON.stringify(ROLES.PAYER_ADMIN.permissions), ROLES.PAYER_ADMIN.description, JSON.stringify(ROLES.PAYER_ADMIN.permissions)]
    );

    // Get actual IDs from DB in case they already existed
    const roleCheck = await query(`SELECT id, name FROM roles`);
    const rolesMap = Object.fromEntries(roleCheck.rows.map((r: { id: string; name: string }) => [r.name, r.id]));
    const finalAdminRoleId = rolesMap['super_admin'];
    const finalPayerRoleId = rolesMap['payer_admin'];

    const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'SuperBingo!2026$';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    // 2. Seed Admin User
    const existingAdmin = await query(`SELECT id FROM users WHERE username = 'admin'`);
    if (existingAdmin.rows.length === 0) {
      await query(
        `INSERT INTO users (id, username, email, password_hash, role_id, is_super_admin)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [randomUUID(), 'admin', 'admin@bingo.com', passwordHash, finalAdminRoleId, 1]
      );
      console.log('Created default admin user (username: admin, password: ' + defaultPassword + ')');
    }

    // 3. Seed Payer User
    const existingPayer = await query(`SELECT id FROM users WHERE username = 'payer'`);
    if (existingPayer.rows.length === 0) {
      await query(
        `INSERT INTO users (id, username, email, password_hash, role_id, is_super_admin)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [randomUUID(), 'payer', 'payer@bingo.com', passwordHash, finalPayerRoleId, 0]
      );
      console.log('Created default payer admin user (username: payer, password: ' + defaultPassword + ')');
    }

    // 4. Seed zbullseyeBingo User
    const existingZbullseye = await query(`SELECT id FROM users WHERE username = 'zbullseyeBingo'`);
    if (existingZbullseye.rows.length === 0) {
      await query(
        `INSERT INTO users (id, username, email, password_hash, role_id, is_super_admin)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [randomUUID(), 'zbullseyeBingo', 'zbullseye@bingo.com', passwordHash, finalAdminRoleId, 1]
      );
      console.log('Created default user (username: zbullseyeBingo, password: ' + defaultPassword + ')');
    }

    console.log('Seed completed successfully');
  } catch (error) {
    console.error('Seed failed:', error);
    throw error;
  }
}

seed();
