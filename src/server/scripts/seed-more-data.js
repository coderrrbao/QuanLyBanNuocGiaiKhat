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

function dateCode(date) {
  return date.slice(2).replaceAll('-', '');
}

function datesInCurrentMonth(today) {
  const [year, month, day] = today.split('-').map(Number);
  return Array.from({ length: day }, (_, index) => (
    `${year}-${String(month).padStart(2, '0')}-${String(index + 1).padStart(2, '0')}`
  ));
}

function createPlaceholders(rows, width, castTypes = []) {
  return rows.map((_, rowIndex) => {
    const offset = rowIndex * width;
    return `(${Array.from({ length: width }, (_, columnIndex) => {
      const cast = castTypes[columnIndex] ? `::${castTypes[columnIndex]}` : '';
      return `$${offset + columnIndex + 1}${cast}`;
    }).join(', ')})`;
  }).join(', ');
}

async function ensureHistoricalShift(client, date, branch) {
  const code = dateCode(date);
  const shift = await client.query(
    `INSERT INTO work_shift (
       shift_code, branch_id, employee_id, open_time, close_time,
       employee_name_snapshot, initial_balance, actual_balance,
       shift_status, difference_status, note
     )
     SELECT $1, branch.branch_id, employee.employee_id, $2::timestamptz,
            $3::timestamptz, employee.full_name, 500000, 500000,
            'closed', 'NONE', 'Ca mẫu dữ liệu tháng hiện tại'
       FROM branch
       JOIN employee ON employee.employee_code = $4
      WHERE branch.branch_code = $5
     ON CONFLICT (shift_code) DO UPDATE
       SET branch_id = EXCLUDED.branch_id,
           employee_id = EXCLUDED.employee_id,
           close_time = EXCLUDED.close_time,
           employee_name_snapshot = EXCLUDED.employee_name_snapshot,
           shift_status = 'closed',
           difference_status = 'NONE',
           note = EXCLUDED.note
     RETURNING shift_id`,
    [
      `DEMO-WS-${branch.key}-${code}`,
      new Date(`${date}T07:00:00+07:00`),
      new Date(`${date}T22:00:00+07:00`),
      branch.employeeCode,
      branch.branchCode,
    ],
  );
  if (shift.rowCount !== 1) {
    throw new Error(`Cannot create the sample work shift for ${branch.branchCode} on ${date}.`);
  }
  return shift.rows[0].shift_id;
}

async function seedMoreData() {
  const { year, month, day } = localDateParts();
  const today = `${year}-${month}-${day}`;
  const dates = datesInCurrentMonth(today);
  const branches = [
    { key: 'DA', branchCode: 'CN-DITAN', employeeCode: 'NV-CASHIER-02', currentEmployeeCode: 'NV-POS-DA-01' },
    { key: 'Q5', branchCode: 'CN-Q5', employeeCode: 'NV-CASHIER-Q5-01', currentEmployeeCode: 'NV-CASHIER-Q5-01' },
  ];
  const productCodes = [
    'CF-MILK',
    'TEA-PEACH',
    'CF-DEN',
    'CF-BACXIU',
    'TEA-VAI',
    'TS-TRUYENTHONG',
    'TS-MATCHA',
    'DX-CHOCO',
    'BANH-CROISSANT',
    'BANH-TIRAMISU',
  ];
  const paymentMethods = ['CASH', 'bankTransfer', 'WALLET', 'SPLIT', 'CASH'];
  const generatedInvoiceCodes = [];
  const generatedShiftIds = [];
  const invoiceSeeds = [];
  const detailSeeds = [];
  const expenseSeeds = [];
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const currentShiftIds = {};
    for (const branch of branches) {
      const currentEmployee = branch.currentEmployeeCode;
      const result = await client.query(
        `SELECT work.shift_id AS "shiftId"
           FROM work_shift work
           JOIN branch ON branch.branch_id = work.branch_id
           JOIN employee ON employee.employee_id = work.employee_id
          WHERE branch.branch_code = $1
            AND employee.employee_code = $2
            AND work.open_time::date = $3::date
            AND work.shift_status = 'open'
          ORDER BY work.open_time DESC
          LIMIT 1`,
        [branch.branchCode, currentEmployee, today],
      );
      if (result.rowCount !== 1) {
        throw new Error(`No open shift found for ${branch.branchCode} today; run seed:current-period first.`);
      }
      currentShiftIds[branch.key] = result.rows[0].shiftId;
    }

    for (const date of dates) {
      const isToday = date === today;
      const shiftIds = {};
      for (const branch of branches) {
        shiftIds[branch.key] = isToday
          ? currentShiftIds[branch.key]
          : await ensureHistoricalShift(client, date, branch);
        generatedShiftIds.push(shiftIds[branch.key]);

        for (let invoiceIndex = 0; invoiceIndex < 5; invoiceIndex += 1) {
          const suffix = String(invoiceIndex + 1).padStart(2, '0');
          const invoiceCode = `DEMO-${branch.key}-${dateCode(date)}-${suffix}`;
          const status = invoiceIndex === 4 ? 'cancelled' : 'paid';
          const paymentMethod = paymentMethods[invoiceIndex];
          const cashReceived = status === 'paid' && paymentMethod === 'CASH' ? 200000 : 0;
          let createdAt;
          if (isToday) {
            createdAt = new Date(Date.now() - (5 - invoiceIndex) * 60 * 1000);
          } else {
            const times = ['08:15', '11:00', '14:30', '17:15', '20:20'];
            createdAt = new Date(`${date}T${times[invoiceIndex]}:00+07:00`);
          }
          invoiceSeeds.push([
            invoiceCode,
            branch.branchCode,
            branch.employeeCode,
            shiftIds[branch.key],
            paymentMethod,
            cashReceived,
            status,
            status === 'cancelled' ? 'Khách đổi ý trước khi pha chế' : null,
            createdAt,
          ]);
          generatedInvoiceCodes.push(invoiceCode);

          const dayNumber = Number(date.slice(-2));
          const productIndex = (dayNumber * 3 + branches.indexOf(branch) * 5 + invoiceIndex * 2) % productCodes.length;
          const productCode = productCodes[productIndex];
          const quantity = 1 + ((dayNumber + invoiceIndex + branches.indexOf(branch)) % 2);
          detailSeeds.push([
            invoiceCode,
            productCode,
            quantity,
            productCode.startsWith('BANH-') ? 'Standard' : 'M',
          ]);
          if (invoiceIndex === 1 || invoiceIndex === 3) {
            const secondProduct = productCodes[(productIndex + 4) % productCodes.length];
            detailSeeds.push([
              invoiceCode,
              secondProduct,
              1,
              secondProduct.startsWith('BANH-') ? 'Standard' : 'M',
            ]);
          }
        }
      }
    }

    await client.query(
      `WITH seed (
         invoice_code, branch_code, employee_code, shift_id,
         payment_method, cash_received, processing_status, cancel_reason, created_at
       ) AS (VALUES ${createPlaceholders(invoiceSeeds, 9, [
         'text', 'text', 'text', 'int', 'varchar', 'numeric', 'varchar', 'text', 'timestamptz',
       ])})
       INSERT INTO invoice (
         invoice_code, branch_id, shift_id, employee_id,
         branch_name_snapshot, employee_code_snapshot, employee_name_snapshot,
         payment_method, cash_received, processing_status, cancel_reason, created_at
       )
       SELECT seed.invoice_code, branch.branch_id, seed.shift_id, employee.employee_id,
              branch.branch_name, employee.employee_code, employee.full_name,
              seed.payment_method, seed.cash_received, seed.processing_status,
              seed.cancel_reason, seed.created_at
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

    await client.query(
      `DELETE FROM invoice_detail
        WHERE invoice_id IN (
          SELECT invoice_id FROM invoice WHERE invoice_code = ANY($1::varchar[])
        )`,
      [generatedInvoiceCodes],
    );

    await client.query(
      `WITH seed (invoice_code, product_code, quantity, size_name) AS
         (VALUES ${createPlaceholders(detailSeeds, 4, ['text', 'text', 'int', 'text'])})
       INSERT INTO invoice_detail (
         invoice_id, product_id, product_code, product_name, size_name,
         unit_price, quantity
       )
       SELECT invoice.invoice_id, product.product_id, product.product_code,
              product.product_name, seed.size_name,
              COALESCE(branch_price.custom_price, product.price), seed.quantity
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
      [generatedInvoiceCodes],
    );

    const expenseTypes = [
      ['ELECTRICITY', 'Chi phí điện vận hành'],
      ['WATER', 'Chi phí nước vận hành'],
      ['INTERNET', 'Chi phí internet cửa hàng'],
      ['MAINTENANCE', 'Bảo trì thiết bị cửa hàng'],
      ['MARKETING', 'Chi phí quảng bá cửa hàng'],
      ['OTHER', 'Vật tư tiêu hao trong ngày'],
    ];
    for (const date of dates) {
      const dayNumber = Number(date.slice(-2));
      if (dayNumber % 3 !== 1) continue;
      for (const [branchIndex, branch] of branches.entries()) {
        const [category, title] = expenseTypes[(dayNumber + branchIndex) % expenseTypes.length];
        expenseSeeds.push([
          `DEMO-EXP-${branch.key}-${dateCode(date)}`,
          branch.branchCode,
          branch.key === 'DA' ? 'NV-MANAGER-DIAN' : 'NV-MANAGER-Q5',
          category,
          title,
          120000 + dayNumber * 3500 + branchIndex * 27500,
          category === 'OTHER' ? 'CASH' : 'bankTransfer',
          date,
        ]);
      }
    }
    const payrollDate = dates.find((date) => date.endsWith('-25'));
    if (payrollDate) {
      for (const [branchIndex, branch] of branches.entries()) {
        expenseSeeds.push([
          `DEMO-PAY-${branch.key}-${dateCode(payrollDate)}`,
          branch.branchCode,
          branch.key === 'DA' ? 'NV-ADMIN' : 'NV-MANAGER-Q5',
          'OTHER',
          'Chi phí lương nhân viên kỳ tháng hiện tại',
          branchIndex === 0 ? 6500000 : 5200000,
          'bankTransfer',
          payrollDate,
        ]);
      }
    }
    await client.query(
      `WITH seed (
         expense_code, branch_code, employee_code, category,
         title, amount, payment_method, expense_date
       ) AS (VALUES ${createPlaceholders(expenseSeeds, 8, [
         'text', 'text', 'text', 'varchar', 'text', 'numeric', 'varchar', 'date',
       ])})
       INSERT INTO operating_expense (
         expense_code, branch_id, paid_by_id, paid_by_name_snapshot,
         expense_category, title, expense_date, amount, payment_method,
         is_deducted_from_shift_till, approval_status, note
       )
       SELECT seed.expense_code, branch.branch_id, employee.employee_id, employee.full_name,
              seed.category, seed.title, seed.expense_date, seed.amount, seed.payment_method,
              FALSE, 'APPROVED', 'Dữ liệu mẫu tháng hiện tại'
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
      expenseSeeds.flat(),
    );

    const importDates = dates.filter((date) => [3, 10, 17, 24].includes(Number(date.slice(-2))));
    const importSeeds = [];
    for (const date of importDates) {
      for (const branch of branches) {
        const isDian = branch.key === 'DA';
        const supplierCode = isDian ? 'NCC-CAPHE' : 'NCC-VINAMILK-DL';
        const ingredientCode = isDian ? 'ING-ROBUSTA' : 'ING-SUA-DAC';
        const quantity = isDian ? 2500 : 3000;
        const unitCost = isDian ? 250 : 60;
        importSeeds.push({
          ticketCode: `DEMO-IT-${branch.key}-${dateCode(date)}`,
          batchCode: `DEMO-B-${branch.key}-${dateCode(date)}`,
          branchCode: branch.branchCode,
          employeeCode: isDian ? 'NV-MANAGER-DIAN' : 'NV-MANAGER-Q5',
          supplierCode,
          ingredientCode,
          quantity,
          unitCost,
          date,
        });
      }
    }
    for (const seed of importSeeds) {
      const importedAt = new Date(`${seed.date}T09:00:00+07:00`);
      const ticket = await client.query(
        `INSERT INTO inventory_import_ticket (
           ticket_code, branch_id, import_time, employee_id, confirmed_by_id,
           supplier_id, supplier_name_snapshot, employee_name_snapshot,
           total_amount, payment_status, processing_status, note
         )
         SELECT $1, branch.branch_id, $2::timestamptz, employee.employee_id,
                admin.employee_id, supplier.supplier_id, supplier.supplier_name,
                employee.full_name, $3::numeric, 'PAID', 'completed',
                'Dữ liệu mẫu nhập hàng tháng hiện tại'
           FROM branch
           JOIN employee ON employee.employee_code = $4
           JOIN employee admin ON admin.employee_code = 'NV-ADMIN'
           JOIN supplier ON supplier.supplier_code = $5
          WHERE branch.branch_code = $6
         ON CONFLICT (ticket_code) DO UPDATE
           SET import_time = EXCLUDED.import_time,
               employee_id = EXCLUDED.employee_id,
               confirmed_by_id = EXCLUDED.confirmed_by_id,
               supplier_id = EXCLUDED.supplier_id,
               supplier_name_snapshot = EXCLUDED.supplier_name_snapshot,
               total_amount = EXCLUDED.total_amount,
               payment_status = EXCLUDED.payment_status,
               processing_status = EXCLUDED.processing_status,
               note = EXCLUDED.note
         RETURNING ticket_id`,
        [
          seed.ticketCode,
          importedAt,
          seed.quantity * seed.unitCost,
          seed.employeeCode,
          seed.supplierCode,
          seed.branchCode,
        ],
      );
      if (ticket.rowCount !== 1) {
        throw new Error(`Could not create sample import ${seed.ticketCode}; a reference record is missing.`);
      }

      const batch = await client.query(
        `INSERT INTO inventory_batch (
           batch_code, branch_id, ticket_id, item_type, ingredient_id,
           item_name_snapshot, item_unit_snapshot, quantity, remaining_quantity,
           import_date, expiry_date, unit_cost
         )
         SELECT $1, ticket.branch_id, ticket.ticket_id, 'INGREDIENT',
                ingredient.ingredient_id, ingredient.ingredient_name, ingredient.unit,
                $2::numeric, $2::numeric, $3::date, ($3::date + INTERVAL '180 days')::date,
                $4::numeric
           FROM inventory_import_ticket ticket
           JOIN ingredient ON ingredient.ingredient_code = $5
          WHERE ticket.ticket_code = $6
         ON CONFLICT (batch_code) DO UPDATE
           SET ticket_id = EXCLUDED.ticket_id,
               quantity = EXCLUDED.quantity,
               remaining_quantity = EXCLUDED.remaining_quantity,
               import_date = EXCLUDED.import_date,
               expiry_date = EXCLUDED.expiry_date,
               unit_cost = EXCLUDED.unit_cost,
               deleted_at = NULL
         RETURNING batch_id`,
        [
          seed.batchCode,
          seed.quantity,
          seed.date,
          seed.unitCost,
          seed.ingredientCode,
          seed.ticketCode,
        ],
      );
      if (batch.rowCount !== 1) {
        throw new Error(`Could not create sample inventory batch ${seed.batchCode}.`);
      }
    }

    const uniqueShiftIds = [...new Set(generatedShiftIds)];
    await client.query(
      `UPDATE work_shift work
          SET total_cash_sales = COALESCE((
                SELECT SUM(invoice.final_amount)
                  FROM invoice
                 WHERE invoice.shift_id = work.shift_id
                   AND invoice.processing_status = 'paid'
                   AND invoice.payment_method = 'CASH'
              ), 0),
              total_bank_turnover = COALESCE((
                SELECT SUM(invoice.final_amount)
                  FROM invoice
                 WHERE invoice.shift_id = work.shift_id
                   AND invoice.processing_status = 'paid'
                   AND invoice.payment_method = 'bankTransfer'
              ), 0),
              total_wallet_turnover = COALESCE((
                SELECT SUM(invoice.final_amount)
                  FROM invoice
                 WHERE invoice.shift_id = work.shift_id
                   AND invoice.processing_status = 'paid'
                   AND invoice.payment_method = 'WALLET'
              ), 0),
              total_expense_paid_from_till = COALESCE((
                SELECT SUM(expense.amount)
                  FROM operating_expense expense
                 WHERE expense.shift_id = work.shift_id
                   AND expense.is_deducted_from_shift_till
                   AND expense.payment_method = 'CASH'
                   AND expense.approval_status = 'APPROVED'
                   AND expense.deleted_at IS NULL
              ), 0),
              actual_balance = CASE
                WHEN work.shift_status = 'closed'
                  THEN work.initial_balance
                    + COALESCE((
                        SELECT SUM(invoice.final_amount)
                          FROM invoice
                         WHERE invoice.shift_id = work.shift_id
                           AND invoice.processing_status = 'paid'
                           AND invoice.payment_method = 'CASH'
                      ), 0)
                    - COALESCE((
                        SELECT SUM(expense.amount)
                          FROM operating_expense expense
                         WHERE expense.shift_id = work.shift_id
                           AND expense.is_deducted_from_shift_till
                           AND expense.payment_method = 'CASH'
                           AND expense.approval_status = 'APPROVED'
                           AND expense.deleted_at IS NULL
                      ), 0)
                ELSE work.actual_balance
              END
        WHERE work.shift_id = ANY($1::int[])`,
      [uniqueShiftIds],
    );

    await client.query(
      `INSERT INTO shift_attendance_log (
         branch_id, shift_id, employee_id, action_type, verified_status,
         confidence_score, liveness_passed, created_at
       )
       SELECT work.branch_id, work.shift_id, work.employee_id, 'openShift',
              'SUCCESS', 96.5, TRUE, work.open_time
         FROM work_shift work
        WHERE work.shift_id = ANY($1::int[])
          AND NOT EXISTS (
            SELECT 1 FROM shift_attendance_log log
             WHERE log.shift_id = work.shift_id
               AND log.action_type = 'openShift'
          )`,
      [uniqueShiftIds],
    );

    await client.query('COMMIT');
    console.info(
      `Seeded ${invoiceSeeds.length} invoices, ${uniqueShiftIds.length} shifts, ${expenseSeeds.length} expenses, and ${importSeeds.length} import tickets for ${today}.`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seedMoreData().catch((error) => {
  console.error('Additional data seed failed:', error.message);
  process.exitCode = 1;
});
