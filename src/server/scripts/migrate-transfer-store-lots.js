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
    await client.query('ALTER TABLE inventory_batch ALTER COLUMN ticket_id DROP NOT NULL');
    await client.query(
      'ALTER TABLE inventory_batch ADD COLUMN IF NOT EXISTS source_transfer_detail_id INT DEFAULT NULL',
    );
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'chk_inventory_batch_origin'
             AND conrelid = 'inventory_batch'::regclass
        ) THEN
          ALTER TABLE inventory_batch
            ADD CONSTRAINT chk_inventory_batch_origin CHECK (
              (ticket_id IS NOT NULL AND source_transfer_detail_id IS NULL) OR
              (ticket_id IS NULL AND source_transfer_detail_id IS NOT NULL)
            );
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
           WHERE conname = 'fk_inventory_batch_source_transfer_detail'
             AND conrelid = 'inventory_batch'::regclass
        ) THEN
          ALTER TABLE inventory_batch
            ADD CONSTRAINT fk_inventory_batch_source_transfer_detail
            FOREIGN KEY (source_transfer_detail_id)
            REFERENCES inventory_transfer_detail (transfer_detail_id)
            ON DELETE RESTRICT;
        END IF;
      END;
      $$
    `);
    await client.query(
      `CREATE UNIQUE INDEX IF NOT EXISTS uq_inventory_batch_source_transfer_detail
         ON inventory_batch (source_transfer_detail_id)
         WHERE source_transfer_detail_id IS NOT NULL`,
    );
    await client.query('COMMIT');
    console.log('Transfer receipt now creates traceable store inventory lots.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(`Could not prepare transfer-created inventory lots: ${error.message}`);
  process.exitCode = 1;
});
