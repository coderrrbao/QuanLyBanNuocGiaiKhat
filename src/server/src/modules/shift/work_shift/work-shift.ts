import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../../database/database.module.js';
import type { DatabaseClient, TransactionalDatabaseClient } from '../../../database/database.types.js';
import { requireRow } from '../../../database/repositories/repository.helpers.js';
import type { CloseWorkShiftDto } from './dto/close-work-shift.dto.js';
import type { OpenWorkShiftDto } from './dto/open-work-shift.dto.js';
import type { ResolveWorkShiftDifferenceDto } from './dto/resolve-work-shift-difference.dto.js';
import type { WorkShiftQueryDto } from './dto/work-shift-query.dto.js';

const workShiftSelect = `
  SELECT work.shift_id AS "shiftId",
         work.shift_code AS "shiftCode",
         work.branch_id AS "branchId",
         branch.branch_name AS "branchName",
         work.employee_id AS "employeeId",
         COALESCE(work.employee_name_snapshot, employee.full_name) AS "employeeName",
         work.schedule_id AS "scheduleId",
         work.open_time AS "openTime",
         work.close_time AS "closeTime",
         work.initial_balance AS "initialBalance",
         work.actual_balance AS "actualBalance",
         work.difference_amount AS "differenceAmount",
         work.difference_status AS "differenceStatus",
         work.total_cash_sales AS "totalCashSales",
         work.total_bank_turnover AS "totalBankTurnover",
         work.total_expense_paid_from_till AS "totalExpensePaidFromTill",
         COALESCE(sales.order_count, 0) AS "orderCount",
         COALESCE(sales.revenue, 0) AS revenue,
         COALESCE(sales.cash_sales, 0) AS cash,
         COALESCE(sales.bank_turnover, 0) AS "bankTurnover",
         COALESCE(expenses.cash_expense, 0) AS "cashExpense",
         work.initial_balance
           + COALESCE(sales.cash_sales, 0)
           - COALESCE(expenses.cash_expense, 0) AS "expectedCash",
         work.shift_status AS "shiftStatus",
         work.note,
         work.created_at AS "createdAt",
         work.updated_at AS "updatedAt"
    FROM work_shift work
    JOIN branch ON branch.branch_id = work.branch_id
    LEFT JOIN employee ON employee.employee_id = work.employee_id
    LEFT JOIN LATERAL (
      SELECT COUNT(invoice.invoice_id)
               FILTER (WHERE invoice.processing_status = 'paid')::int AS order_count,
             COALESCE(SUM(invoice.final_amount)
               FILTER (WHERE invoice.processing_status = 'paid'), 0) AS revenue,
             COALESCE(SUM(invoice.final_amount)
               FILTER (
                 WHERE invoice.processing_status = 'paid'
                   AND invoice.payment_method = 'CASH'
               ), 0) AS cash_sales,
             COALESCE(SUM(invoice.final_amount)
               FILTER (
                 WHERE invoice.processing_status = 'paid'
                   AND invoice.payment_method = 'bankTransfer'
               ), 0) AS bank_turnover
        FROM invoice
       WHERE invoice.shift_id = work.shift_id
    ) sales ON TRUE
    LEFT JOIN LATERAL (
      SELECT COALESCE(SUM(expense.amount)
               FILTER (
                 WHERE expense.is_deducted_from_shift_till
                     AND expense.payment_method = 'CASH'
                     AND COALESCE(
                       to_jsonb(expense) ->> 'approval_status',
                       'APPROVED'
                     ) = 'APPROVED'
                     AND to_jsonb(expense) ->> 'deleted_at' IS NULL
               ), 0) AS cash_expense
        FROM operating_expense expense
       WHERE expense.shift_id = work.shift_id
    ) expenses ON TRUE`;

@Injectable()
export class WorkShift {
  shift_id!: number;
  shift_code!: string;
  branch_id!: number;
  employee_id!: number | null;
  schedule_id!: number | null;
  open_time!: Date | string;
  close_time!: Date | string | null;
  employee_name_snapshot!: string | null;
  initial_balance!: number | string;
  actual_balance!: number | string | null;
  difference_amount!: number | string | null;
  difference_status!: 'NONE' | 'PENDING' | 'storeExpense' | 'refundCustomer' | null;
  total_cash_sales!: number | string | null;
  total_bank_turnover!: number | string | null;
  total_expense_paid_from_till!: number | string | null;
  shift_status!: 'open' | 'closed' | 'forceClosed';
  note!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(@Inject(DATABASE) private readonly database: TransactionalDatabaseClient) {}

  async findAll(query: WorkShiftQueryDto) {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
    const result = await this.database.query(
      `${workShiftSelect}
       WHERE ($1::int IS NULL OR work.branch_id = $1)
         AND ($2::date IS NULL OR work.open_time::date >= $2)
         AND ($3::date IS NULL OR work.open_time::date <= $3)
         AND ($4::varchar IS NULL OR work.shift_status = $4)
         AND ($5::int IS NULL OR work.employee_id = $5)
       ORDER BY work.open_time DESC, work.shift_id DESC`,
      [
        query.branchId ?? null,
        query.fromDate ?? null,
        query.toDate ?? null,
        query.shiftStatus ?? null,
        query.employeeId ?? null,
      ],
    );
    return result.rows;
  }

  async findById(id: number) {
    const result = await this.database.query(
      `${workShiftSelect}
       WHERE work.shift_id = $1`,
      [id],
    );
    return requireRow(result.rows, 'Work shift');
  }

  async resolveDifference(
    id: number,
    differenceStatus: ResolveWorkShiftDifferenceDto['differenceStatus'],
    branchId?: number | null,
  ) {
    const result = await this.database.query(
      `UPDATE work_shift
          SET difference_status = $2,
              updated_at = CURRENT_TIMESTAMP
        WHERE shift_id = $1
          AND ($3::int IS NULL OR branch_id = $3)
      RETURNING shift_id AS "shiftId",
                shift_code AS "shiftCode",
                difference_status AS "differenceStatus"`,
      [id, differenceStatus, branchId ?? null],
    );
    return requireRow(result.rows, 'Work shift');
  }

  async getCurrentSummary(query: WorkShiftQueryDto) {
    const result = await this.database.query(
      `${workShiftSelect}
       WHERE work.shift_status = 'open'
         AND ($1::int IS NULL OR work.branch_id = $1)
         AND ($2::int IS NULL OR work.employee_id = $2)
       ORDER BY work.open_time DESC, work.shift_id DESC
       LIMIT 1`,
      [query.branchId ?? null, query.employeeId ?? null],
    );
    const summary = result.rows[0];
    if (!summary) throw new NotFoundException('No open work shift found');
    return summary;
  }

  async findAttendance(shiftId: number) {
    const exists = await this.database.query(
      'SELECT 1 FROM work_shift WHERE shift_id = $1',
      [shiftId],
    );
    if (exists.rows.length === 0) {
      throw new NotFoundException('Work shift not found');
    }

    const result = await this.database.query(
      `SELECT log.log_id AS "logId",
              log.branch_id AS "branchId",
              log.shift_id AS "shiftId",
              log.employee_id AS "employeeId",
              employee.full_name AS "employeeName",
              log.action_type AS "actionType",
              log.created_at AS "createdAt"
         FROM shift_attendance_log log
         LEFT JOIN employee ON employee.employee_id = log.employee_id
        WHERE log.shift_id = $1
        ORDER BY log.created_at, log.log_id`,
      [shiftId],
    );
    return result.rows;
  }

  async openForStaff(input: OpenWorkShiftDto) {
    if (!input.scheduleId) {
      throw new BadRequestException('Nhân viên chỉ được mở ca theo lịch đã được phân công.');
    }
    return this.open(input);
  }

  async open(input: OpenWorkShiftDto) {
    const shiftCode = `WS-${randomUUID()}`;
    const result = await this.database.query(
      `WITH eligible_context AS MATERIALIZED (
         SELECT branch.branch_id,
                branch.branch_name,
                employee.employee_id,
                employee.full_name,
                schedule.schedule_id,
                COALESCE($5::numeric, branch.default_initial_balance) AS initial_balance
           FROM branch
           JOIN employee
             ON employee.employee_id = $3
            AND employee.branch_id = branch.branch_id
            AND employee.deleted_at IS NULL
           LEFT JOIN shift_schedule schedule
             ON schedule.schedule_id = $4
            AND schedule.branch_id = branch.branch_id
            AND schedule.employee_id = employee.employee_id
            AND schedule.work_date = CURRENT_DATE
            AND schedule.schedule_status = 'assigned'
          WHERE branch.branch_id = $2
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
            AND ($4::int IS NULL OR schedule.schedule_id IS NOT NULL)
            AND NOT EXISTS (
              SELECT 1
                FROM work_shift existing
               WHERE existing.shift_status = 'open'
                 AND existing.employee_id = employee.employee_id
            )
       ),
       inserted_shift AS (
         INSERT INTO work_shift (
           shift_code, branch_id, employee_id, schedule_id,
           employee_name_snapshot, initial_balance, shift_status, note
         )
         SELECT $1, context.branch_id, context.employee_id,
                context.schedule_id, context.full_name,
                context.initial_balance, 'open', NULLIF($6::text, '')
           FROM eligible_context context
         RETURNING shift_id, shift_code, branch_id, employee_id,
                   schedule_id, open_time, close_time, employee_name_snapshot,
                   initial_balance, actual_balance, difference_amount,
                   difference_status, total_cash_sales, total_bank_turnover,
                   total_expense_paid_from_till,
                   shift_status, note, created_at, updated_at
       ),
       attendance_log AS (
         INSERT INTO shift_attendance_log (
           branch_id, shift_id, employee_id, action_type
         )
         SELECT shift.branch_id, shift.shift_id, shift.employee_id,
                'openShift'
           FROM inserted_shift shift
         RETURNING log_id
       )
       SELECT shift.shift_id AS "shiftId",
              shift.shift_code AS "shiftCode",
              shift.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              shift.employee_id AS "employeeId",
              shift.schedule_id AS "scheduleId",
              shift.open_time AS "openTime",
              shift.close_time AS "closeTime",
              shift.employee_name_snapshot AS "employeeName",
              shift.initial_balance AS "initialBalance",
              shift.shift_status AS "shiftStatus",
              shift.note,
              shift.created_at AS "createdAt",
              shift.updated_at AS "updatedAt"
         FROM inserted_shift shift
         JOIN branch ON branch.branch_id = shift.branch_id`,
      [
        shiftCode,
        input.branchId,
        input.employeeId,
        input.scheduleId ?? null,
        input.initialBalance ?? null,
        input.note ?? null,
      ],
    );
    const shift = result.rows[0];
    if (!shift) {
      throw new BadRequestException(
        'Không thể mở ca: nhân viên, chi nhánh hoặc lịch không hợp lệ; nhân viên có thể đang có ca mở.',
      );
    }
    return shift;
  }

  async close(
    id: number,
    input: CloseWorkShiftDto,
    scope?: { branchId: number; employeeId?: number },
  ) {
    return this.database.transaction(async database => {
      const lockedShift = await database.query(
        `SELECT shift_id
           FROM work_shift
          WHERE shift_id = $1
            AND shift_status = 'open'
            AND ($2::int IS NULL OR branch_id = $2)
            AND ($3::int IS NULL OR employee_id = $3)
          FOR UPDATE`,
        [id, scope?.branchId ?? null, scope?.employeeId ?? null],
      );
      if (lockedShift.rows.length === 0) {
        throw new BadRequestException('Ca không tồn tại hoặc đã được đóng.');
      }

      const pendingTillExpenses = await database.query(
        `SELECT 1
           FROM operating_expense
          WHERE shift_id = $1
            AND approval_status = 'PENDING'
            AND deleted_at IS NULL
            AND is_deducted_from_shift_till
            AND payment_method = 'CASH'
          LIMIT 1`,
        [id],
      );
      if (pendingTillExpenses.rows.length > 0) {
        throw new BadRequestException('Không thể đóng ca khi còn chi phí tiền mặt chờ Admin duyệt.');
      }

      const result = await database.query(
      `WITH target_shift AS MATERIALIZED (
         SELECT work.shift_id, work.branch_id, work.employee_id,
                work.schedule_id, work.initial_balance
           FROM work_shift work
          WHERE work.shift_id = $1
            AND work.shift_status = 'open'
             AND ($4::int IS NULL OR work.branch_id = $4)
             AND ($5::int IS NULL OR work.employee_id = $5)
          FOR UPDATE
       ),
       sales_summary AS (
         SELECT target.shift_id,
                COUNT(invoice.invoice_id)
                  FILTER (WHERE invoice.processing_status = 'paid')::int AS order_count,
                COALESCE(SUM(invoice.final_amount)
                  FILTER (WHERE invoice.processing_status = 'paid'), 0) AS revenue,
                COALESCE(SUM(invoice.final_amount)
                  FILTER (
                    WHERE invoice.processing_status = 'paid'
                      AND invoice.payment_method = 'CASH'
                  ), 0) AS cash_sales,
                COALESCE(SUM(invoice.final_amount)
                  FILTER (
                    WHERE invoice.processing_status = 'paid'
                      AND invoice.payment_method = 'bankTransfer'
                  ), 0) AS bank_turnover
           FROM target_shift target
           LEFT JOIN invoice ON invoice.shift_id = target.shift_id
          GROUP BY target.shift_id
       ),
       expense_summary AS (
         SELECT target.shift_id,
                COALESCE(SUM(expense.amount)
                  FILTER (
                    WHERE expense.is_deducted_from_shift_till
                         AND expense.payment_method = 'CASH'
                         AND expense.approval_status = 'APPROVED'
                         AND expense.deleted_at IS NULL
                  ), 0) AS cash_expense
           FROM target_shift target
           LEFT JOIN operating_expense expense
             ON expense.shift_id = target.shift_id
          GROUP BY target.shift_id
       ),
       closed_shift AS (
         UPDATE work_shift work
            SET close_time = CURRENT_TIMESTAMP,
                actual_balance = $2,
                total_cash_sales = sales.cash_sales,
                total_bank_turnover = sales.bank_turnover,
                total_expense_paid_from_till = expenses.cash_expense,
                difference_amount = ROUND(
                  $2::numeric
                  - target.initial_balance
                  - sales.cash_sales
                  + expenses.cash_expense,
                  2
                ),
                difference_status = CASE
                  WHEN ROUND(
                    $2::numeric
                    - target.initial_balance
                    - sales.cash_sales
                    + expenses.cash_expense,
                    2
                  ) = 0 THEN 'NONE'
                  ELSE 'PENDING'
                END,
                shift_status = 'closed',
                note = COALESCE(NULLIF($3::text, ''), work.note)
           FROM target_shift target
           JOIN sales_summary sales ON sales.shift_id = target.shift_id
           JOIN expense_summary expenses ON expenses.shift_id = target.shift_id
          WHERE work.shift_id = target.shift_id
         RETURNING work.shift_id, work.shift_code, work.branch_id,
                   work.employee_id, work.schedule_id,
                   work.open_time, work.close_time, work.employee_name_snapshot,
                   work.initial_balance, work.actual_balance,
                   work.difference_amount, work.difference_status,
                   work.total_cash_sales, work.total_bank_turnover,
                   work.total_expense_paid_from_till,
                   work.shift_status, work.note, work.created_at, work.updated_at
       ),
       updated_schedule AS (
         UPDATE shift_schedule schedule
            SET schedule_status = 'completed'
           FROM closed_shift work
          WHERE schedule.schedule_id = work.schedule_id
            AND schedule.schedule_status = 'assigned'
         RETURNING schedule.schedule_id
       ),
       attendance_log AS (
         INSERT INTO shift_attendance_log (
           branch_id, shift_id, employee_id, action_type
         )
         SELECT work.branch_id, work.shift_id, work.employee_id,
                'closeShift'
           FROM closed_shift work
         RETURNING log_id
       )
       SELECT work.shift_id AS "shiftId",
              work.shift_code AS "shiftCode",
              work.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              work.employee_id AS "employeeId",
              work.schedule_id AS "scheduleId",
              work.open_time AS "openTime",
              work.close_time AS "closeTime",
              work.employee_name_snapshot AS "employeeName",
              work.initial_balance AS "initialBalance",
              work.actual_balance AS "actualBalance",
              work.difference_amount AS "differenceAmount",
              work.difference_status AS "differenceStatus",
              work.total_cash_sales AS "totalCashSales",
              work.total_bank_turnover AS "totalBankTurnover",
              work.total_expense_paid_from_till AS "totalExpensePaidFromTill",
              work.shift_status AS "shiftStatus",
              work.note,
              work.created_at AS "createdAt",
              work.updated_at AS "updatedAt"
         FROM closed_shift work
         JOIN branch ON branch.branch_id = work.branch_id`,
      [id, input.actualCash, input.note ?? null, scope?.branchId ?? null, scope?.employeeId ?? null],
    );
      const shift = result.rows[0];
      if (!shift) {
        throw new BadRequestException('Ca không tồn tại hoặc đã được đóng.');
      }
      return shift;
    });
  }
}
