import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../apps/api/bingo.db');

try {
    const db = new Database(dbPath);
    console.log('Testing RETURNING clause...');
    const result = db.prepare('INSERT INTO roles (id, name, description) VALUES (?, ?, ?) RETURNING id, name').all(['test-id-' + Date.now(), 'test-role-' + Date.now(), 'test desc']);
    console.log('Result:', result);
} catch (err) {
    console.error('Error testing RETURNING:', err);
}
