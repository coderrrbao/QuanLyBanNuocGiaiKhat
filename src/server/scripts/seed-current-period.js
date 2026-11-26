import 'dotenv/config';
import { resolve } from 'node:path';
import dotenv from 'dotenv';
import pg from 'pg';

dotenv.config({ path: resolve(process.cwd(), '../../.env') });

const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length > 0) {
  throw new Error(`Missing database configuration: ${missing.join(', ')}`);
}

const { Pool } = pg;
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

function localDateParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

function buildDate() {
  const { year, month, day } = localDateParts();
  return `${year}-${month}-${day}`;
}

async function ensureOne(client, query, parameters, description) {
  const result = await client.query(query, parameters);
  if (result.rowCount !== 1) {
    throw new Error(`Could not seed ${description}; a required branch, employee, or reference record is missing.`);
  }
  return result.rows[0];
}

async function seedCurrentPeriod() {
  const { year, month, day } = localDateParts();
  const currentDate = `${year}-${month}-${day}`;
  const dateCode = `${year.slice(-2)}${month}${day}`;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    await ensureOne(
      client,
      `INSERT INTO shift_schedule (
         schedule_code, branch_id, employee_id, work_date, shift_name,
         assigned_role, start_time, end_time, schedule_status, note
       )
       SELECT $1, branch.branch_id, employee.employee_id, $2::date, 'Ca Chiều',
              'Thu ngân chính', '13:30'::time, '21:30'::time, 'assigned',
              'Ca mẫu ngày hiện tại'
         FROM branch
         JOIN employee ON employee.employee_code = 'NV-CASHIER-Q5-01'
        WHERE branch.branch_code = 'CN-Q5'
       ON CONFLICT (schedule_code) DO UPDATE
         SET work_date = EXCLUDED.work_date,
             shift_name = EXCLUDED.shift_name,
             start_time = EXCLUDED.start_time,
             end_time = EXCLUDED.end_time,
             note = EXCLUDED.note
       RETURNING schedule_id`,
      [`SCH-Q5-${dateCode}-PM`, currentDate],
      'Quận 5 shift schedule',
    );

    const q5Shift = await ensureOne(
      client,
      `INSERT INTO work_shift (
         shift_code, branch_id, employee_id, schedule_id, open_time,
         employee_name_snapshot, initial_balance, shift_status, note
       )
       SELECT $1, branch.branch_id, employee.employee_id, schedule.schedule_id,
              $2::timestamptz, employee.full_name, 500000, 'open',
              'Ca mẫu ngày hiện tại'
         FROM branch
         JOIN employee ON employee.employee_code = 'NV-CASHIER-Q5-01'
         JOIN shift_schedule schedule
           ON schedule.schedule_code = $3
          AND schedule.employee_id = employee.employee_id
        WHERE branch.branch_code = 'CN-Q5'
       ON CONFLICT (shift_code) DO UPDATE
         SET branch_id = EXCLUDED.branch_id,
             employee_id = EXCLUDED.employee_id,
             schedule_id = EXCLUDED.schedule_id,
             employee_name_snapshot = EXCLUDED.employee_name_snapshot
       RETURNING shift_id`,
      [`WS-Q5-${dateCode}-PM`, new Date(`${currentDate}T13:30:00+07:00`), `SCH-Q5-${dateCode}-PM`],
      'Quận 5 work shift',
    );

    let daShiftResult = await client.query(
      `SELECT work.shift_id AS "shiftId"
         FROM work_shift work
         JOIN employee ON employee.employee_id = work.employee_id
         JOIN branch ON branch.branch_id = work.branch_id
        WHERE employee.employee_code = 'NV-POS-DA-01'
          AND branch.branch_code = 'CN-DITAN'
          AND work.open_time::date = $1::date
          AND work.shift_status = 'open'
        ORDER BY work.open_time DESC
        LIMIT 1`,
      [currentDate],
    );
    if (daShiftResult.rowCount === 0) {
      daShiftResult = await client.query(
        `INSERT INTO work_shift (
           shift_code, branch_id, employee_id, open_time, employee_name_snapshot,
           initial_balance, shift_status, note
         )
         SELECT $1, branch.branch_id, employee.employee_id, $2::timestamptz,
                employee.full_name, 500000, 'open', 'Ca mẫu ngày hiện tại'
           FROM branch
           JOIN employee ON employee.employee_code = 'NV-POS-DA-01'
          WHERE branch.branch_code = 'CN-DITAN'
         ON CONFLICT (shift_code) DO UPDATE
           SET shift_status = 'open'
         RETURNING shift_id AS "shiftId"`,
        [`WS-DA-${dateCode}-POS`, new Date(`${currentDate}T13:30:00+07:00`)],
      );
    }
    if (daShiftResult.rowCount !== 1) {
      throw new Error('Could not seed the Dĩ An work shift; run seed:admin first.');
    }
    const daShiftId = daShiftResult.rows[0].shiftId;

    const invoiceSeeds = [
      [`INV-DA-${dateCode}-001`, 'CN-DITAN', 'NV-POS-DA-01', daShiftId, 'CASH', 100000, 'paid', null],
      [`INV-DA-${dateCode}-002`, 'CN-DITAN', 'NV-POS-DA-01', daShiftId, 'bankTransfer', 0, 'paid', null],
      [`INV-DA-${dateCode}-003`, 'CN-DITAN', 'NV-POS-DA-01', daShiftId, 'WALLET', 0, 'paid', null],
      [`INV-DA-${dateCode}-004`, 'CN-DITAN', 'NV-POS-DA-01', daShiftId, 'SPLIT', 0, 'paid', null],
      [`INV-DA-${dateCode}-005`, 'CN-DITAN', 'NV-POS-DA-01', daShiftId, 'CASH', 100000, 'paid', null],
      [`INV-Q5-${dateCode}-001`, 'CN-Q5', 'NV-CASHIER-Q5-01', q5Shift.shiftId, 'CASH', 100000, 'paid', null],
      [`INV-Q5-${dateCode}-002`, 'CN-Q5', 'NV-CASHIER-Q5-01', q5Shift.shiftId, 'bankTransfer', 0, 'paid', null],
      [`INV-Q5-${dateCode}-003`, 'CN-Q5', 'NV-CASHIER-Q5-01', q5Shift.shiftId, 'WALLET', 0, 'paid', null],
      [`INV-Q5-${dateCode}-004`, 'CN-Q5', 'NV-CASHIER-Q5-01', q5Shift.shiftId, 'CASH', 0, 'cancelled', 'Khách đổi ý trước khi pha chế'],
    ];
    const invoicePlaceholders = invoiceSeeds.map((_, index) => {
      const offset = index * 8;
      return `($${offset + 1}::text, $${offset + 2}::text, $${offset + 3}::text, $${offset + 4}::int, $${offset + 5}::varchar, $${offset + 6}::numeric, $${offset + 7}::varchar, $${offset + 8}::text)`;
    });
    await client.query(
      `WITH seed (
         invoice_code, branch_code, employee_code, shift_id,
         payment_method, cash_received, processing_status, cancel_reason
       ) AS (VALUES ${invoicePlaceholders.join(', ')})
       INSERT INTO invoice (
         invoice_code, branch_id, shift_id, employee_id,
         branch_name_snapshot, employee_code_snapshot, employee_name_snapshot,
         payment_method, cash_received, processing_status, cancel_reason, created_at
       )
       SELECT seed.invoice_code, branch.branch_id, seed.shift_id, employee.employee_id,
              branch.branch_name, employee.employee_code, employee.full_name,
              seed.payment_method, seed.cash_received, seed.processing_status,
              seed.cancel_reason, CURRENT_TIMESTAMP - INTERVAL '5 minutes'
         FROM seed
         JOIN branch ON branch.branch_code = seed.branch_code
         JOIN employee ON employee.employee_code = seed.employee_code
       ON CONFLICT (invoice_code) DO UPDATE
         SET branch_id = EXCLUDED.branch_id,
             shift_id = EXCLUDED.shift_id,
             employee_id = EXCLUDED.employee_id,
             branch_name_snapshot = EXCLUDED.branch_name_snapshot,
             employee_code_snapshot = EXCLUDED.employee_code_snapshot,
             employee_name_snapshot = EXCLUDED.employee_name_snapshot,
             payment_method = EXCLUDED.payment_method,
             cash_received = EXCLUDED.cash_received,
             processing_status = EXCLUDED.processing_status,
             cancel_reason = EXCLUDED.cancel_reason`,
      invoiceSeeds.flat(),
    );

    const invoiceCodes = invoiceSeeds.map(([code]) => code);
    await client.query(
      `DELETE FROM invoice_detail
        WHERE invoice_id IN (SELECT invoice_id FROM invoice WHERE invoice_code = ANY($1::varchar[]))`,
      [invoiceCodes],
    );

    const detailSeeds = [
      [`INV-DA-${dateCode}-001`, 'CF-MILK', 2, 'M'],
      [`INV-DA-${dateCode}-002`, 'TEA-PEACH', 1, 'M'],
      [`INV-DA-${dateCode}-003`, 'TS-MATCHA', 1, 'M'],
      [`INV-DA-${dateCode}-004`, 'CF-DEN', 1, 'M'],
      [`INV-DA-${dateCode}-004`, 'BANH-CROISSANT', 1, 'Standard'],
      [`INV-DA-${dateCode}-005`, 'TEA-VAI', 2, 'M'],
      [`INV-Q5-${dateCode}-001`, 'TS-TRUYENTHONG', 1, 'M'],
      [`INV-Q5-${dateCode}-002`, 'CF-BACXIU', 1, 'M'],
      [`INV-Q5-${dateCode}-002`, 'TEA-PEACH', 1, 'M'],
      [`INV-Q5-${dateCode}-003`, 'DX-CHOCO', 1, 'M'],
      [`INV-Q5-${dateCode}-004`, 'CF-MILK', 1, 'M'],
    ];
    const detailPlaceholders = detailSeeds.map((_, index) => {
      const offset = index * 4;
      return `($${offset + 1}::text, $${offset + 2}::text, $${offset + 3}::int, $${offset + 4}::text)`;
    });
    await client.query(
      `WITH seed (invoice_code, product_code, quantity, size_name) AS
         (VALUES ${detailPlaceholders.join(', ')})
       INSERT INTO invoice_detail (
         invoice_id, product_id, product_code, product_name, size_name,
         unit_price, quantity
       )
       SELECT invoice.invoice_id, product.product_id, product.product_code,
              product.product_name, seed.size_name,
              COALESCE(branch_price.custom_price, product.price),
              seed.quantity
         FROM seed
         JOIN invoice ON invoice.invoice_code = seed.invoice_code
         JOIN product ON product.product_code = seed.product_code
         JOIN branch ON branch.branch_id = invoice.branch_id
         LEFT JOIN branch_product_price branch_price
           ON branch_price.branch_id = branch.branch_id
          AND branch_price.product_id = product.product_id`,
      detailSeeds.flat(),
    );
    await client.query(
      `UPDATE invoice
          SET total_amount = (
                SELECT COALESCE(SUM(detail.subtotal), 0)
                  FROM invoice_detail detail
                 WHERE detail.invoice_id = invoice.invoice_id
              ),
              discount_amount = 0,
              change_amount = GREATEST(
                cash_received - (
                  SELECT COALESCE(SUM(detail.subtotal), 0)
                    FROM invoice_detail detail
                   WHERE detail.invoice_id = invoice.invoice_id
                ),
                0
              )
        WHERE invoice_code = ANY($1::varchar[])`,
      [invoiceCodes],
    );

    const expenseSeeds = [
      [`EXP-DA-${dateCode}-LABOR`, 'CN-DITAN', 'NV-ADMIN', 'OTHER', 'Chi phí lương nhân viên ngày hiện tại', 450000, 'bankTransfer'],
      [`EXP-DA-${dateCode}-ELEC`, 'CN-DITAN', 'NV-MANAGER-DIAN', 'ELECTRICITY', 'Chi phí điện vận hành trong ngày', 380000, 'bankTransfer'],
      [`EXP-Q5-${dateCode}-SUPPLY`, 'CN-Q5', 'NV-MANAGER-Q5', 'OTHER', 'Mua bổ sung nguyên liệu trong ngày', 150000, 'CASH'],
    ];
    const expensePlaceholders = expenseSeeds.map((_, index) => {
      const offset = index * 7 + 1;
      return `($${offset + 1}::text, $${offset + 2}::text, $${offset + 3}::text, $${offset + 4}::varchar, $${offset + 5}::text, $${offset + 6}::numeric, $${offset + 7}::varchar)`;
    });
    await client.query(
      `WITH seed (expense_code, branch_code, employee_code, category, title, amount, payment_method) AS
         (VALUES ${expensePlaceholders.join(', ')})
       INSERT INTO operating_expense (
         expense_code, branch_id, paid_by_id, paid_by_name_snapshot,
         expense_category, title, expense_date, amount, payment_method,
         is_deducted_from_shift_till, approval_status, note
       )
       SELECT seed.expense_code, branch.branch_id, employee.employee_id, employee.full_name,
              seed.category, seed.title, $1::date, seed.amount, seed.payment_method,
              FALSE, 'APPROVED', 'Dữ liệu mẫu ngày hiện tại'
         FROM seed
         JOIN branch ON branch.branch_code = seed.branch_code
         JOIN employee ON employee.employee_code = seed.employee_code
       ON CONFLICT (expense_code) DO UPDATE
         SET branch_id = EXCLUDED.branch_id,
             paid_by_id = EXCLUDED.paid_by_id,
             paid_by_name_snapshot = EXCLUDED.paid_by_name_snapshot,
             expense_category = EXCLUDED.expense_category,
             title = EXCLUDED.title,
             expense_date = EXCLUDED.expense_date,
             amount = EXCLUDED.amount,
             payment_method = EXCLUDED.payment_method,
             approval_status = EXCLUDED.approval_status,
             deleted_at = NULL`,
      [currentDate, ...expenseSeeds.flat()],
    );

    await ensureOne(
      client,
      `INSERT INTO inventory_import_ticket (
         ticket_code, branch_id, import_time, employee_id, confirmed_by_id,
         supplier_id, supplier_name_snapshot, employee_name_snapshot,
         total_amount, payment_status, processing_status, note
       )
       SELECT $1, branch.branch_id, CURRENT_TIMESTAMP, manager.employee_id, admin.employee_id,
              supplier.supplier_id, supplier.supplier_name, manager.full_name,
              1200000, 'PAID', 'completed', 'Nhập bổ sung nguyên liệu ngày hiện tại'
         FROM branch
         JOIN employee manager ON manager.employee_code = 'NV-MANAGER-DIAN'
         JOIN employee admin ON admin.employee_code = 'NV-ADMIN'
         JOIN supplier ON supplier.supplier_code = 'NCC-CAPHE'
        WHERE branch.branch_code = 'CN-DITAN'
       ON CONFLICT (ticket_code) DO UPDATE
         SET branch_id = EXCLUDED.branch_id,
             employee_id = EXCLUDED.employee_id,
             confirmed_by_id = EXCLUDED.confirmed_by_id,
             supplier_id = EXCLUDED.supplier_id,
             supplier_name_snapshot = EXCLUDED.supplier_name_snapshot,
             total_amount = EXCLUDED.total_amount,
             payment_status = EXCLUDED.payment_status,
             processing_status = EXCLUDED.processing_status,
             note = EXCLUDED.note
       RETURNING ticket_id`,
      [`IT-DA-${dateCode}-001`],
      'current-day import ticket',
    );

    await ensureOne(
      client,
      `INSERT INTO inventory_batch (
         batch_code, branch_id, ticket_id, item_type, ingredient_id,
         item_name_snapshot, item_unit_snapshot, quantity, remaining_quantity,
         import_date, expiry_date, unit_cost
       )
       SELECT $1, ticket.branch_id, ticket.ticket_id, 'INGREDIENT', ingredient.ingredient_id,
              ingredient.ingredient_name, ingredient.unit, 4000, 4000,
              $2::date, ($2::date + INTERVAL '180 days')::date, 300
         FROM inventory_import_ticket ticket
         JOIN ingredient ON ingredient.ingredient_code = 'ING-ROBUSTA'
        WHERE ticket.ticket_code = $3
       ON CONFLICT (batch_code) DO UPDATE
         SET ticket_id = EXCLUDED.ticket_id,
             quantity = EXCLUDED.quantity,
             remaining_quantity = EXCLUDED.remaining_quantity,
             import_date = EXCLUDED.import_date,
             expiry_date = EXCLUDED.expiry_date,
             unit_cost = EXCLUDED.unit_cost,
             deleted_at = NULL
       RETURNING batch_id`,
      [`B-DA-${dateCode}-ROBUSTA`, currentDate, `IT-DA-${dateCode}-001`],
      'current-day inventory batch',
    );

    await client.query(
      `INSERT INTO shift_attendance_log (
         branch_id, shift_id, employee_id, action_type, verified_status,
         confidence_score, liveness_passed, created_at
       )
       SELECT work.branch_id, work.shift_id, work.employee_id, 'openShift',
              'SUCCESS', 97.5, TRUE, work.open_time
         FROM work_shift work
        WHERE work.shift_id = ANY($1::int[])
          AND NOT EXISTS (
            SELECT 1
              FROM shift_attendance_log log
             WHERE log.shift_id = work.shift_id
               AND log.action_type = 'openShift'
          )`,
      [[daShiftId, q5Shift.shiftId]],
    );

    await client.query(
      `INSERT INTO system_audit_log (
         branch_id, employee_id, action_type, risk_level,
         entity_name, record_id, description, metadata_json, created_at
       )
       SELECT branch.branch_id, employee.employee_id, 'SEED_CURRENT_PERIOD',
              'INFO', 'invoice', $1::varchar, 'Tạo dữ liệu mẫu bán hàng ngày hiện tại',
              jsonb_build_object('seed', 'current-period'), CURRENT_TIMESTAMP
         FROM branch
         JOIN employee ON employee.employee_code = 'NV-POS-DA-01'
        WHERE branch.branch_code = 'CN-DITAN'
          AND NOT EXISTS (
            SELECT 1 FROM system_audit_log
             WHERE action_type = 'SEED_CURRENT_PERIOD'
               AND entity_name = 'invoice'
               AND record_id = $1::varchar
          )`,
      [`INV-DA-${dateCode}-001`],
    );

    await client.query('COMMIT');
    console.info(`Seeded current-day shifts, invoices, expenses, inventory, and audit data for ${currentDate}.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedCurrentPeriod().catch((error) => {
  console.error('Current-period seed failed:', error.message);
  process.exitCode = 1;
});
