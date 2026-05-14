import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../apps/api/bingo.db');

try {
    const db = new Database(dbPath);
    const user = db.prepare("SELECT * FROM users WHERE email = 'anteneh@test.com' OR username = 'Anteneh'").get();
    console.log('User found:', user);
} catch (err) {
    console.error('Error:', err);
}
