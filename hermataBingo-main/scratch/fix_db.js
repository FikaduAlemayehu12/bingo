import { query } from '../apps/api/src/lib/db.js';

async function fixDb() {
  try {
    await query("ALTER TABLE games ADD COLUMN is_fee_deducted BOOLEAN DEFAULT 0;");
    console.log("Column is_fee_deducted added successfully.");
  } catch (e) {
    console.log("Column might already exist or error: ", e.message);
  }
  process.exit(0);
}

fixDb();
