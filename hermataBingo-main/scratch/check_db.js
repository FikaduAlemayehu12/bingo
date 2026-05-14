import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../apps/api/bingo.db');

console.log('Checking database at:', dbPath);

try {
    const db = new Database(dbPath);
    const users = db.prepare('SELECT id, username, is_active FROM users').all();
    console.log('Users in DB:', users);
} catch (err) {
    console.error('Error checking DB:', err);
}
