import dotenv from 'dotenv';
import pg from 'pg';
import { resolve } from 'node:path';

dotenv.config({ path: resolve(process.cwd(), '../../.env') });

const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(`Missing database configuration: ${missing.join(', ')}`);
}

const pool = new pg.Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

async function migrate() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(
      'ALTER TABLE inventory_import_ticket ADD COLUMN IF NOT EXISTS is_opening_stock BOOLEAN NOT NULL DEFAULT FALSE',
    );
    const result = await client.query(
      `UPDATE inventory_import_ticket
          SET is_opening_stock = TRUE
        WHERE ticket_code IN ('IT-MENU-DA-001', 'IT-MENU-Q5-001')
          AND is_opening_stock = FALSE`,
    );
    await client.query('COMMIT');
    console.log(`Marked ${result.rowCount} opening-stock import ticket(s).`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(`Could not mark opening-stock import tickets: ${error.message}`);
  process.exitCode = 1;
});
