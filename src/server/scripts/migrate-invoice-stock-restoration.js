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
      'ALTER TABLE invoice ADD COLUMN IF NOT EXISTS inventory_deduction_recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NULL',
    );
    await client.query(`
      CREATE TABLE IF NOT EXISTS invoice_inventory_deduction (
        deduction_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        invoice_id INT NOT NULL REFERENCES invoice (invoice_id) ON DELETE CASCADE,
        counter_id INT DEFAULT NULL REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
        semi_product_batch_id INT DEFAULT NULL REFERENCES semi_product_batch (batch_id) ON DELETE RESTRICT,
        quantity NUMERIC(10, 2) NOT NULL CHECK (quantity > 0),
        reversed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
        created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT chk_invoice_inventory_deduction_source CHECK (
          (counter_id IS NOT NULL AND semi_product_batch_id IS NULL) OR
          (counter_id IS NULL AND semi_product_batch_id IS NOT NULL)
        )
      )
    `);
    await client.query(
      'CREATE INDEX IF NOT EXISTS idx_invoice_inventory_deduction_invoice ON invoice_inventory_deduction (invoice_id, reversed_at)',
    );
    await client.query('COMMIT');
    console.log('Invoice stock restoration schema is ready.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(`Could not prepare invoice stock restoration: ${error.message}`);
  process.exitCode = 1;
});
