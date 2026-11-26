import 'dotenv/config';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';
import bcrypt from 'bcryptjs';

dotenv.config({ path: resolve(process.cwd(), '../../.env') });

const { Pool } = pg;
const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(`Missing database configuration: ${missing.join(', ')}`);
}

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const seedSql = `
  INSERT INTO role (role_code, role_name, allowed_platform)
  VALUES
    ('ADMIN', 'Chủ chuỗi / Quản trị viên', 'ADMIN'),
    ('MANAGER', 'Quản lý chi nhánh', 'ADMIN'),
    ('CASHIER', 'Thu ngân POS', 'POS'),
    ('BARISTA', 'Pha chế quầy', 'POS')
  ON CONFLICT (role_code) DO UPDATE
  SET role_name = EXCLUDED.role_name,
      allowed_platform = EXCLUDED.allowed_platform,
      deleted_at = NULL;

  CREATE TABLE IF NOT EXISTS "user" (
    user_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    employee_id INT UNIQUE REFERENCES employee (employee_id) ON DELETE SET NULL,
    role_id INT NOT NULL REFERENCES role (role_id) ON DELETE RESTRICT,
    username VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    display_name VARCHAR(100) NOT NULL DEFAULT 'Admin',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL
  );
`;

async function seedAdmin() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(seedSql);

    const username = process.env.ADMIN_SEED_USERNAME || 'admin';
    const pin = process.env.ADMIN_SEED_PIN || '12345678';
    const pinHash = await bcrypt.hash(pin, 12);
    await client.query(
      `INSERT INTO "user" (employee_id, role_id, username, password_hash, display_name)
       SELECT NULL, r.role_id, $1, $2, 'Admin'
       FROM role r
       WHERE r.role_code = 'ADMIN'
         AND r.deleted_at IS NULL
       ON CONFLICT (username) DO UPDATE
       SET employee_id = NULL,
           role_id = EXCLUDED.role_id,
           password_hash = EXCLUDED.password_hash,
           display_name = 'Admin',
           is_active = TRUE,
           deleted_at = NULL`,
      [username, pinHash],
    );

    const posPin = process.env.POS_SEED_PIN || '12345678';
    const posPinHash = await bcrypt.hash(posPin, 12);
    const posAccount = await client.query(
      `INSERT INTO employee (
         employee_code, role_id, branch_id, full_name, gender, phone_number, pin_code
       )
       SELECT 'NV-POS-DA-01', r.role_id, b.branch_id, 'Thu ngân POS Dĩ An', 'other', '0999999999', $1
         FROM role r
         JOIN branch b ON b.branch_code = 'CN-DITAN' AND b.deleted_at IS NULL
        WHERE r.role_code = 'CASHIER'
          AND r.deleted_at IS NULL
       ON CONFLICT (employee_code) DO UPDATE
         SET role_id = EXCLUDED.role_id,
             branch_id = EXCLUDED.branch_id,
             full_name = EXCLUDED.full_name,
             gender = EXCLUDED.gender,
             phone_number = EXCLUDED.phone_number,
             pin_code = EXCLUDED.pin_code,
             deleted_at = NULL`,
      [posPinHash],
    );
    if (posAccount.rowCount !== 1) {
      throw new Error('Could not provision POS account: CASHIER role or CN-DITAN branch was not found.');
    }

    await client.query('COMMIT');
    console.info('Admin and POS seed accounts were ensured.');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedAdmin().catch((error) => {
  console.error('Admin seed failed:', error.message);
  process.exitCode = 1;
});
