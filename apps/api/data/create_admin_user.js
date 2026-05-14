// Script to insert a new user into ./data/bingo.db using better-sqlite3 and bcrypt
// Usage: node create_admin_user.js

const Database = require('better-sqlite3');
const bcrypt = require('bcrypt');

const db = new Database('./data/bingo.db');

async function createUser() {
  const username = 'admin12';
  const email = 'admin12@example.com';
  const password = 'Admin@123';
  const phone = '0912345678';
  const role_id = null;
  const is_active = 1;
  const is_super_admin = 1;
  const balance = 1000.00;

  // Hash the password
  const password_hash = await bcrypt.hash(password, 10);

  // Insert user
  const stmt = db.prepare(`
    INSERT INTO users (username, email, password_hash, phone, role_id, is_active, is_super_admin, balance)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const info = stmt.run(username, email, password_hash, phone, role_id, is_active, is_super_admin, balance);
  console.log('Inserted user with id:', info.lastInsertRowid);
}

createUser().then(() => db.close());
