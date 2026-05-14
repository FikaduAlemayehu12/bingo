import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../apps/api/bingo.db');

console.log('Checking database at:', dbPath);

try {
    const db = new Database(dbPath);
    const info = db.prepare('PRAGMA table_info(users)').all();
    console.log('Columns in users table:', info.map(c => c.name));
    
    const balanceExists = info.some(c => c.name === 'balance');
    console.log('Balance column exists:', balanceExists);
} catch (err) {
    console.error('Error checking DB:', err);
}
