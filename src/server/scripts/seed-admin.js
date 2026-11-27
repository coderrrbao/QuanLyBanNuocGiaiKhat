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
    ('MANAGER', 'Quản lý cửa hàng', 'ADMIN'),
    ('STAFF', 'Nhân viên POS', 'POS')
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
    await client.query(
      `UPDATE employee AS e
          SET role_id = staff.role_id
         FROM role AS legacy
         JOIN role AS staff ON staff.role_code = 'STAFF' AND staff.deleted_at IS NULL
        WHERE e.role_id = legacy.role_id
          AND legacy.role_code IN ('CASHIER', 'BARISTA')`,
    );
    await client.query(
      `UPDATE "user" AS app_user
          SET role_id = staff.role_id
         FROM role AS legacy
         JOIN role AS staff ON staff.role_code = 'STAFF' AND staff.deleted_at IS NULL
        WHERE app_user.role_id = legacy.role_id
          AND legacy.role_code IN ('CASHIER', 'BARISTA')`,
    );
    await client.query(
      `UPDATE role
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE role_code IN ('CASHIER', 'BARISTA')
          AND deleted_at IS NULL`,
    );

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

    const managerUsername = process.env.MANAGER_SEED_USERNAME || 'quanli';
    const managerPin = process.env.MANAGER_SEED_PIN || '12345678';
    const managerPinHash = await bcrypt.hash(managerPin, 12);
    const managerAccount = await client.query(
      `INSERT INTO "user" (employee_id, role_id, username, password_hash, display_name)
       SELECT e.employee_id, r.role_id, $1, $2, e.full_name
         FROM employee e
         JOIN role r ON r.role_code = 'MANAGER' AND r.deleted_at IS NULL
         JOIN branch b ON b.branch_id = e.branch_id
                      AND b.is_active = TRUE
                      AND b.deleted_at IS NULL
        WHERE e.employee_code = 'NV-MANAGER-DIAN'
          AND e.deleted_at IS NULL
       ON CONFLICT (employee_id) DO UPDATE
         SET role_id = EXCLUDED.role_id,
             username = EXCLUDED.username,
             password_hash = EXCLUDED.password_hash,
             display_name = EXCLUDED.display_name,
             is_active = TRUE,
             deleted_at = NULL`,
      [managerUsername, managerPinHash],
    );
    if (managerAccount.rowCount !== 1) {
      throw new Error('Could not provision manager account: MANAGER role, NV-MANAGER-DIAN employee, or active branch was not found.');
    }

    const posPin = process.env.POS_SEED_PIN || '12345678';
    const posPinHash = await bcrypt.hash(posPin, 12);
    const posAccount = await client.query(
      `INSERT INTO employee (
         employee_code, role_id, branch_id, full_name, gender, phone_number, pin_code
       )
      SELECT 'NV-POS-DA-01', r.role_id, b.branch_id, 'Nhân viên POS Dĩ An', 'other', '0999999999', $1
         FROM role r
         JOIN branch b ON b.branch_code = 'CN-DITAN' AND b.deleted_at IS NULL
        WHERE r.role_code = 'STAFF'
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
      throw new Error('Could not provision POS account: STAFF role or CN-DITAN branch was not found.');
    }

    const q5PosPin = process.env.POS_Q5_SEED_PIN || '22446688';
    const q5PosPinHash = await bcrypt.hash(q5PosPin, 12);
    const q5PosAccount = await client.query(
      `INSERT INTO employee (
         employee_code, role_id, branch_id, full_name, gender, phone_number, pin_code
       )
       SELECT 'NV-CASHIER-Q5-01', r.role_id, b.branch_id, 'Võ Thị Mai Anh', 'female', '0944444444', $1
         FROM role r
         JOIN branch b ON b.branch_code = 'CN-Q5' AND b.deleted_at IS NULL
        WHERE r.role_code = 'STAFF'
          AND r.deleted_at IS NULL
       ON CONFLICT (employee_code) DO UPDATE
         SET role_id = EXCLUDED.role_id,
             branch_id = EXCLUDED.branch_id,
             full_name = EXCLUDED.full_name,
             gender = EXCLUDED.gender,
             phone_number = EXCLUDED.phone_number,
             pin_code = EXCLUDED.pin_code,
             deleted_at = NULL`,
      [q5PosPinHash],
    );
    if (q5PosAccount.rowCount !== 1) {
      throw new Error('Could not provision Q5 POS account: STAFF role or CN-Q5 branch was not found.');
    }

    await client.query('COMMIT');
    console.info('Admin, manager, and POS seed accounts were ensured.');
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
