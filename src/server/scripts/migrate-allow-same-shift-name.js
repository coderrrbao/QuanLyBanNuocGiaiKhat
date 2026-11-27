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
    await client.query('ALTER TABLE shift_schedule DROP CONSTRAINT IF EXISTS uq_emp_date_shift');
    await client.query(
      'CREATE INDEX IF NOT EXISTS idx_shift_schedule_employee_date ON shift_schedule (employee_id, work_date)',
    );
    await client.query('COMMIT');
    console.log('Schedule validation now allows same-name shifts when their times do not overlap.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((error) => {
  console.error(`Could not update shift schedule constraints: ${error.message}`);
  process.exitCode = 1;
});
