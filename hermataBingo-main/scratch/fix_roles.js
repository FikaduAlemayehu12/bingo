import Database from 'better-sqlite3';
import path from 'path';

const dbPath = process.env.DATABASE_URL || '/app/apps/api/data/bingo.db';
const db = new Database(dbPath);

console.log('Fixing role IDs...');

const ROLES = [
    { old_name: 'super_admin', new_id: '1e7dd247-8376-4e35-ba40-05221fcec575' },
    { old_name: 'payer_admin', new_id: 'caaecfb4-19f9-4a42-bc73-496548f093bd' }
];

db.transaction(() => {
    for (const role of ROLES) {
        // Get current ID
        const current = db.prepare('SELECT id FROM roles WHERE name = ?').get(role.old_name);
        if (current && current.id !== role.new_id) {
            console.log(`Updating ${role.old_name}: ${current.id} -> ${role.new_id}`);
            
            // 1. Disable foreign key checks temporarily
            db.prepare('PRAGMA foreign_keys = OFF').run();

            // 2. Update role ID
            db.prepare('UPDATE roles SET id = ? WHERE id = ?').run(role.new_id, current.id);

            // 3. Update users referencing this role
            db.prepare('UPDATE users SET role_id = ? WHERE role_id = ?').run(role.new_id, current.id);

            // 4. Re-enable foreign key checks
            db.prepare('PRAGMA foreign_keys = ON').run();
        } else if (!current) {
            console.log(`Role ${role.old_name} not found, skipping.`);
        } else {
            console.log(`Role ${role.old_name} already has correct ID.`);
        }
    }
})();

console.log('Done.');
