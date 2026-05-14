import { query } from '../lib/db.js';
import dotenv from 'dotenv';

dotenv.config();

async function migrate() {
  try {
    console.log('Running SQLite migrations...');

    await query(`
      CREATE TABLE IF NOT EXISTS roles (
        id TEXT PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        description TEXT,
        permissions TEXT NOT NULL DEFAULT '[]',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        username TEXT UNIQUE NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        phone TEXT,
        role_id TEXT REFERENCES roles(id),
        is_active BOOLEAN DEFAULT 1,
        is_super_admin BOOLEAN DEFAULT 0,
        last_login_at TEXT,
        balance DECIMAL(12,2) DEFAULT 0.00,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS refresh_tokens (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
        token TEXT UNIQUE NOT NULL,
        expires_at TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS games (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        status TEXT DEFAULT 'pending',
        config TEXT NOT NULL DEFAULT '{}',
        created_by TEXT REFERENCES users(id),
        payout_policy TEXT,
        started_at TEXT,
        closed_at TEXT,
        is_fee_deducted BOOLEAN DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS game_rounds (
        id TEXT PRIMARY KEY,
        game_id TEXT REFERENCES games(id) ON DELETE CASCADE,
        round_number INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        winning_numbers TEXT DEFAULT '[]',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(game_id, round_number)
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS draw_events (
        id TEXT PRIMARY KEY,
        round_id TEXT REFERENCES game_rounds(id) ON DELETE CASCADE,
        number INTEGER NOT NULL,
        called_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS payout_codes (
        id TEXT PRIMARY KEY,
        game_id TEXT REFERENCES games(id) ON DELETE CASCADE,
        code TEXT UNIQUE NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        status TEXT DEFAULT 'pending',
        redeemed_by TEXT REFERENCES users(id),
        redeemed_at TEXT,
        expires_at TEXT,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS payout_transactions (
        id TEXT PRIMARY KEY,
        code_id TEXT REFERENCES payout_codes(id),
        user_id TEXT REFERENCES users(id),
        amount DECIMAL(12,2) NOT NULL,
        status TEXT DEFAULT 'completed',
        transaction_ref TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id TEXT PRIMARY KEY,
        user_id TEXT REFERENCES users(id),
        action TEXT NOT NULL,
        resource_type TEXT NOT NULL,
        resource_id TEXT,
        details TEXT,
        ip_address TEXT,
        user_agent TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await query(`
      CREATE TABLE IF NOT EXISTS game_players (
        id TEXT PRIMARY KEY,
        game_id TEXT REFERENCES games(id) ON DELETE CASCADE,
        user_id TEXT REFERENCES users(id),
        card_numbers TEXT NOT NULL DEFAULT '[]',
        is_winner BOOLEAN DEFAULT 0,
        joined_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Indices
    await query(`CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_games_created_by ON games(created_by);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_payout_codes_code ON payout_codes(code);`);
    await query(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);`);

    await query(`
      CREATE TABLE IF NOT EXISTS refill_codes (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE NOT NULL,
        amount DECIMAL(12,2) NOT NULL,
        status TEXT DEFAULT 'pending',
        redeemed_by TEXT REFERENCES users(id),
        redeemed_at TEXT,
        created_by TEXT REFERENCES users(id),
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await query(`CREATE INDEX IF NOT EXISTS idx_refill_codes_code ON refill_codes(code);`);

    console.log('SQLite migration completed successfully');
  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  }
}

migrate();
