import Database from "better-sqlite3";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

dotenv.config();

// Resolve current file directory
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Always resolve DB inside apps/api/data
const dbDir = path.resolve(__dirname, "../../data");

// Ensure directory exists
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Final database file path
const dbPath = path.join(dbDir, "bingo.db");

// Create SQLite connection
const db = new Database(dbPath);

// Enable foreign keys for SQLite
db.pragma("foreign_keys = ON");

export async function query(text: string, params: unknown[] = []) {
  // Convert Postgres $1, $2... to SQLite ?
  const sqliteText = text.replace(/\$\d+/g, "?");

  const startTime = Date.now();

  try {
    const stmt = db.prepare(sqliteText);

    const isRead =
      sqliteText.trim().toLowerCase().startsWith("select") ||
      sqliteText.trim().toLowerCase().startsWith("with") ||
      sqliteText.trim().toLowerCase().startsWith("pragma") ||
      /\breturning\b/i.test(sqliteText);

    const duration = Date.now() - startTime;

    if (isRead) {
      const rows = stmt.all(params) as any[];

      console.log("Executed query", {
        text: sqliteText.substring(0, 50),
        duration,
        rows: rows.length,
        params,
      });

      return { rows, rowCount: rows.length };
    } else {
      const info = stmt.run(params);

      console.log("Executed query", {
        text: sqliteText.substring(0, 50),
        duration,
        rows: 1,
        params,
      });

      return { rows: [], rowCount: info.changes };
    }
  } catch (error) {
    console.error("Database query error:", {
      text: sqliteText,
      error,
    });
    throw error;
  }
}

export async function getClient() {
  return db;
}

export { db };