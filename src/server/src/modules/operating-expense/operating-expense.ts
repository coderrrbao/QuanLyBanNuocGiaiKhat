import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../database/database.module.js';
import type {
  DatabaseClient,
  TransactionalDatabaseClient,
} from '../../database/database.types.js';
import type { AdminIdentity } from '../inventory/inventory-auth.js';
import type {
  CreateOperatingExpenseDto,
  OperatingExpenseQueryDto,
} from './dto/operating-expense.dto.js';

const expenseSelect = `
  SELECT expense.expense_id AS "expenseId",
         expense.expense_code AS "expenseCode",
         expense.branch_id AS "branchId",
         branch.branch_name AS "branchName",
         expense.shift_id AS "shiftId",
         work.shift_code AS "shiftCode",
         work.shift_status AS "shiftStatus",
         expense.paid_by_id AS "paidById",
         COALESCE(expense.paid_by_name_snapshot, paid_by.full_name) AS "paidByName",
         expense.expense_category AS "expenseCategory",
         expense.title,
         expense.expense_date AS "expenseDate",
         expense.amount,
         expense.payment_method AS "paymentMethod",
         expense.is_deducted_from_shift_till AS "isDeductedFromShiftTill",
         expense.note,
         expense.approval_status AS "approvalStatus",
         expense.created_by_id AS "createdById",
         COALESCE(expense.created_by_name_snapshot, creator.full_name) AS "createdByName",
         expense.reviewed_by_id AS "reviewedById",
         COALESCE(expense.reviewed_by_name_snapshot, approver.full_name) AS "reviewedByName",
         expense.reviewed_at AS "reviewedAt",
         expense.rejection_reason AS "rejectionReason",
         expense.deleted_at AS "deletedAt",
         expense.created_at AS "createdAt",
         expense.updated_at AS "updatedAt"
    FROM operating_expense expense
    JOIN branch ON branch.branch_id = expense.branch_id
    LEFT JOIN work_shift work ON work.shift_id = expense.shift_id
    LEFT JOIN employee paid_by ON paid_by.employee_id = expense.paid_by_id
    LEFT JOIN employee creator ON creator.employee_id = expense.created_by_id
    LEFT JOIN employee approver ON approver.employee_id = expense.reviewed_by_id`;

type ExpenseRow = {
  expenseId: number;
  expenseCode: string;
  branchId: number;
  shiftId: number | null;
  paidById: number | null;
  expenseCategory: string;
  title: string;
  expenseDate: string;
  amount: number | string;
  paymentMethod: 'CASH' | 'bankTransfer';
  isDeductedFromShiftTill: boolean;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdById: number | null;
  shiftStatus: string | null;
  deletedAt: Date | null;
};

function assertAdmin(identity: AdminIdentity) {
  if (identity.roleCode !== 'ADMIN') {
    throw new ForbiddenException('Chỉ Admin mới được duyệt hoặc khôi phục chi phí.');
  }
}

@Injectable()
export class OperatingExpense {
  expense_id!: number;
  expense_code!: string;
  branch_id!: number;
  shift_id!: number | null;
  paid_by_id!: number | null;
  paid_by_name_snapshot!: string | null;
  expense_category!: string;
  title!: string;
  expense_date!: Date | string;
  amount!: number | string;
  payment_method!: 'CASH' | 'bankTransfer';
  is_deducted_from_shift_till!: boolean;
  note!: string | null;
  approval_status!: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_by_id!: number | null;
  created_by_name_snapshot!: string | null;
  reviewed_by_id!: number | null;
  reviewed_by_name_snapshot!: string | null;
  reviewed_at!: Date | string | null;
  rejection_reason!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
  ) {}

  async getOptions(identity: AdminIdentity) {
    const branchId = this.getManagerBranchScope(identity);

    const [branches, employees, shifts] = await Promise.all([
      this.database.query(
        `SELECT branch_id AS "branchId", branch_name AS "branchName"
           FROM branch
          WHERE is_active = TRUE
            AND deleted_at IS NULL
            AND ($1::int IS NULL OR branch_id = $1)
          ORDER BY branch_name`,
        [branchId],
      ),
      this.database.query(
        `SELECT employee_id AS "employeeId",
                branch_id AS "branchId",
                full_name AS "fullName"
           FROM employee
          WHERE deleted_at IS NULL
            AND ($1::int IS NULL OR branch_id = $1)
          ORDER BY full_name`,
        [branchId],
      ),
      this.database.query(
        `SELECT work.shift_id AS "shiftId",
                work.shift_code AS "shiftCode",
                work.branch_id AS "branchId",
                work.employee_name_snapshot AS "employeeName"
           FROM work_shift work
          WHERE work.shift_status = 'open'
            AND ($1::int IS NULL OR work.branch_id = $1)
          ORDER BY work.open_time DESC`,
        [branchId],
      ),
    ]);

    return {
      branches: branches.rows,
      employees: employees.rows,
      openShifts: shifts.rows,
    };
  }

  findAll(query: OperatingExpenseQueryDto, identity: AdminIdentity) {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
    const branchId = identity.roleCode === 'MANAGER'
      ? this.getManagerBranchScope(identity)
      : query.branchId ?? null

    return this.database.query(
      `${expenseSelect}
       WHERE ($1::int IS NULL OR expense.branch_id = $1)
         AND ($2::date IS NULL OR expense.expense_date >= $2)
         AND ($3::date IS NULL OR expense.expense_date <= $3)
         AND ($4::varchar IS NULL OR expense.approval_status = $4)
         AND ($5::varchar IS NULL OR expense.expense_category = $5)
         AND ($6::varchar IS NULL OR expense.payment_method = $6)
         AND ($7::boolean OR expense.deleted_at IS NULL)
       ORDER BY expense.expense_date DESC, expense.expense_id DESC`,
      [
        branchId,
        query.fromDate ?? null,
        query.toDate ?? null,
        query.approvalStatus ?? null,
        query.expenseCategory ?? null,
        query.paymentMethod ?? null,
        identity.roleCode === 'ADMIN' && query.includeDeleted === true,
      ],
    ).then(result => result.rows);
  }

  async findById(id: number, identity: AdminIdentity) {
    const branchId = this.getManagerBranchScope(identity)
    const result = await this.database.query(
      `${expenseSelect}
       WHERE expense.expense_id = $1
         AND expense.deleted_at IS NULL
         AND ($2::int IS NULL OR expense.branch_id = $2)`,
      [id, branchId],
    );
    const expense = result.rows[0];
    if (!expense) throw new NotFoundException('Không tìm thấy chi phí.');
    return expense;
  }

  async create(input: CreateOperatingExpenseDto, identity: AdminIdentity) {
    const branchId = identity.roleCode === 'MANAGER'
      ? this.getManagerBranchScope(identity)
      : input.branchId;
    if (branchId === null || branchId === undefined) {
      throw new BadRequestException('Vui lòng chọn chi nhánh.');
    }

    return this.database.transaction(async database => {
      await this.assertBranch(database, branchId);
      await this.assertShift(database, branchId, input);
      const paidBy = await this.resolvePaidBy(database, branchId, input.paidById, identity);
      const approvalStatus = identity.roleCode === 'ADMIN' ? 'APPROVED' : 'PENDING';
      const expenseCode = `EXP-${branchId}-${randomUUID().slice(0, 8).toUpperCase()}`;
      const inserted = await database.query<{ expenseId: number }>(
        `INSERT INTO operating_expense (
           expense_code, branch_id, shift_id, paid_by_id, paid_by_name_snapshot,
           expense_category, title, expense_date, amount, payment_method,
           is_deducted_from_shift_till, note, approval_status, created_by_id,
           created_by_name_snapshot, reviewed_by_id, reviewed_by_name_snapshot,
           reviewed_at
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, COALESCE($8::date, CURRENT_DATE),
           $9, $10, $11, $12, $13::varchar, $14::int, $15::varchar,
           CASE WHEN $13::varchar = 'APPROVED' THEN $14::int ELSE NULL END,
           CASE WHEN $13::varchar = 'APPROVED' THEN $15::varchar ELSE NULL END,
           CASE WHEN $13::varchar = 'APPROVED' THEN CURRENT_TIMESTAMP ELSE NULL END
         )
         RETURNING expense_id AS "expenseId"`,
        [
          expenseCode,
          branchId,
          input.shiftId ?? null,
          paidBy.employeeId,
          paidBy.name,
          input.expenseCategory,
          input.title,
          input.expenseDate ?? null,
          input.amount,
          input.paymentMethod,
          input.isDeductedFromShiftTill,
          input.note ?? null,
          approvalStatus,
          identity.employeeId,
          identity.employeeName,
        ],
      );
      return this.findByIdUsing(database, inserted.rows[0].expenseId);
    });
  }

  async update(id: number, input: CreateOperatingExpenseDto, identity: AdminIdentity) {
    return this.database.transaction(async database => {
      const current = await this.lockExpense(database, id, identity);
      this.assertCanEdit(current, identity);
      if (current.approvalStatus === 'REJECTED') {
        throw new BadRequestException('Chi phí bị từ chối không thể sửa; hãy tạo yêu cầu mới.');
      }
      if (identity.roleCode === 'MANAGER' && input.branchId !== undefined && input.branchId !== current.branchId) {
        throw new ForbiddenException('Quản lý chỉ được tạo chi phí cho chi nhánh của mình.');
      }
      const branchId = identity.roleCode === 'MANAGER' ? identity.branchId : input.branchId ?? current.branchId;
      if (branchId !== current.branchId) {
        throw new BadRequestException('Không thể chuyển chi phí sang chi nhánh khác.');
      }

      await this.assertBranch(database, branchId);
      await this.assertShift(database, branchId, input);
      this.assertMutableTillExpense(current);
      const paidBy = await this.resolvePaidBy(database, branchId, input.paidById, identity);
      await database.query(
        `UPDATE operating_expense
            SET shift_id = $2,
                paid_by_id = $3,
                paid_by_name_snapshot = $4,
                expense_category = $5,
                title = $6,
                expense_date = COALESCE($7::date, CURRENT_DATE),
                amount = $8,
                payment_method = $9,
                is_deducted_from_shift_till = $10,
                note = $11,
                reviewed_by_id = CASE
                  WHEN approval_status = 'APPROVED' THEN $12
                  ELSE reviewed_by_id
                END,
                reviewed_by_name_snapshot = CASE
                  WHEN approval_status = 'APPROVED' THEN $13
                  ELSE reviewed_by_name_snapshot
                END,
                reviewed_at = CASE
                  WHEN approval_status = 'APPROVED' THEN CURRENT_TIMESTAMP
                  ELSE reviewed_at
                END
          WHERE expense_id = $1
            AND deleted_at IS NULL`,
        [
          id,
          input.shiftId ?? null,
          paidBy.employeeId,
          paidBy.name,
          input.expenseCategory,
          input.title,
          input.expenseDate ?? null,
          input.amount,
          input.paymentMethod,
          input.isDeductedFromShiftTill,
          input.note ?? null,
          identity.employeeId,
          identity.employeeName,
        ],
      );
      return this.findByIdUsing(database, id);
    });
  }

  async approve(id: number, identity: AdminIdentity) {
    assertAdmin(identity);
    return this.database.transaction(async database => {
      const expense = await this.lockExpense(database, id, identity);
      if (expense.approvalStatus !== 'PENDING') {
        throw new BadRequestException('Chỉ chi phí đang chờ duyệt mới được duyệt.');
      }
      await this.assertOpenTillShift(database, expense);
      await database.query(
        `UPDATE operating_expense
            SET approval_status = 'APPROVED',
                reviewed_by_id = $2,
                reviewed_by_name_snapshot = $3,
                reviewed_at = CURRENT_TIMESTAMP,
                rejection_reason = NULL
          WHERE expense_id = $1 AND deleted_at IS NULL`,
        [id, identity.employeeId, identity.employeeName],
      );
      return this.findByIdUsing(database, id);
    });
  }

  async reject(id: number, reason: string, identity: AdminIdentity) {
    assertAdmin(identity);
    if (!reason) throw new BadRequestException('Vui lòng nhập lý do từ chối.');
    return this.database.transaction(async database => {
      const expense = await this.lockExpense(database, id, identity);
      if (expense.approvalStatus !== 'PENDING') {
        throw new BadRequestException('Chỉ chi phí đang chờ duyệt mới được từ chối.');
      }
      await database.query(
        `UPDATE operating_expense
            SET approval_status = 'REJECTED',
                reviewed_by_id = $2,
                reviewed_by_name_snapshot = $3,
                reviewed_at = CURRENT_TIMESTAMP,
                rejection_reason = $4
          WHERE expense_id = $1 AND deleted_at IS NULL`,
        [id, identity.employeeId, identity.employeeName, reason],
      );
      return this.findByIdUsing(database, id);
    });
  }

  async remove(id: number, identity: AdminIdentity) {
    return this.database.transaction(async database => {
      const expense = await this.lockExpense(database, id, identity);
      this.assertCanEdit(expense, identity);
      this.assertMutableTillExpense(expense);
      await database.query(
        `UPDATE operating_expense
            SET deleted_at = CURRENT_TIMESTAMP
          WHERE expense_id = $1 AND deleted_at IS NULL`,
        [id],
      );
      return { expenseId: id, deletedAt: new Date().toISOString() };
    });
  }

  async restore(id: number, identity: AdminIdentity) {
    assertAdmin(identity);
    return this.database.transaction(async database => {
      const result = await database.query<ExpenseRow>(
        `SELECT expense.expense_id AS "expenseId",
                expense.expense_code AS "expenseCode",
                expense.branch_id AS "branchId",
                expense.shift_id AS "shiftId",
                expense.paid_by_id AS "paidById",
                expense.expense_category AS "expenseCategory",
                expense.title,
                expense.expense_date AS "expenseDate",
                expense.amount,
                expense.payment_method AS "paymentMethod",
                expense.is_deducted_from_shift_till AS "isDeductedFromShiftTill",
                expense.approval_status AS "approvalStatus",
                expense.created_by_id AS "createdById",
                work.shift_status AS "shiftStatus",
                expense.deleted_at AS "deletedAt"
           FROM operating_expense expense
           LEFT JOIN work_shift work ON work.shift_id = expense.shift_id
          WHERE expense.expense_id = $1 AND expense.deleted_at IS NOT NULL
          FOR UPDATE OF expense`,
        [id],
      );
      const expense = result.rows[0];
      if (!expense) throw new NotFoundException('Không tìm thấy chi phí đã xóa.');
      this.assertMutableTillExpense(expense);
      await database.query(
        `UPDATE operating_expense
            SET deleted_at = NULL
          WHERE expense_id = $1 AND deleted_at IS NOT NULL`,
        [id],
      );
      return this.findByIdUsing(database, id);
    });
  }

  private async lockExpense(database: DatabaseClient, id: number, identity: AdminIdentity) {
    const branchId = this.getManagerBranchScope(identity)
    const result = await database.query<ExpenseRow>(
      `SELECT expense.expense_id AS "expenseId",
              expense.expense_code AS "expenseCode",
              expense.branch_id AS "branchId",
              expense.shift_id AS "shiftId",
              expense.paid_by_id AS "paidById",
              expense.expense_category AS "expenseCategory",
              expense.title,
              expense.expense_date AS "expenseDate",
              expense.amount,
              expense.payment_method AS "paymentMethod",
              expense.is_deducted_from_shift_till AS "isDeductedFromShiftTill",
              expense.approval_status AS "approvalStatus",
              expense.created_by_id AS "createdById",
              work.shift_status AS "shiftStatus",
              expense.deleted_at AS "deletedAt"
         FROM operating_expense expense
         LEFT JOIN work_shift work ON work.shift_id = expense.shift_id
        WHERE expense.expense_id = $1
          AND expense.deleted_at IS NULL
          AND ($2::int IS NULL OR expense.branch_id = $2)
        FOR UPDATE OF expense`,
      [id, branchId],
    );
    const expense = result.rows[0];
    if (!expense) throw new NotFoundException('Không tìm thấy chi phí.');
    return expense;
  }

  private assertCanEdit(expense: ExpenseRow, identity: AdminIdentity) {
    if (
      identity.roleCode === 'MANAGER'
      && (expense.approvalStatus !== 'PENDING' || expense.createdById !== identity.employeeId)
    ) {
      throw new ForbiddenException('Quản lý chỉ được sửa hoặc xóa chi phí đang chờ duyệt do mình tạo.');
    }
  }

  private assertMutableTillExpense(expense: ExpenseRow) {
    if (
      expense.isDeductedFromShiftTill
      && expense.paymentMethod === 'CASH'
      && expense.shiftId !== null
      && expense.shiftStatus !== 'open'
    ) {
      throw new BadRequestException('Không thể thay đổi chi phí tiền mặt sau khi ca đã đóng.');
    }
  }

  private async assertOpenTillShift(database: DatabaseClient, expense: ExpenseRow) {
    if (!expense.isDeductedFromShiftTill || expense.paymentMethod !== 'CASH') return;
    if (expense.shiftId === null) {
      throw new BadRequestException('Chi phí tiền mặt trừ két phải được gắn với ca đang mở.');
    }
    const result = await database.query<{ shiftStatus: string }>(
      `SELECT shift_status AS "shiftStatus"
         FROM work_shift
        WHERE shift_id = $1 AND branch_id = $2
        FOR UPDATE`,
      [expense.shiftId, expense.branchId],
    );
    if (result.rows[0]?.shiftStatus !== 'open') {
      throw new BadRequestException('Chỉ duyệt khoản trừ két khi ca liên quan vẫn đang mở.');
    }
  }

  private async assertBranch(database: DatabaseClient, branchId: number) {
    const result = await database.query(
      `SELECT 1
         FROM branch
        WHERE branch_id = $1
          AND is_active = TRUE
          AND deleted_at IS NULL`,
      [branchId],
    );
    if (result.rows.length === 0) throw new BadRequestException('Chi nhánh không hoạt động hoặc không tồn tại.');
  }

  private async assertShift(
    database: DatabaseClient,
    branchId: number,
    input: CreateOperatingExpenseDto,
  ) {
    if (input.paymentMethod === 'CASH' && input.isDeductedFromShiftTill && !input.shiftId) {
      throw new BadRequestException('Chi phí tiền mặt trừ két phải chọn ca đang mở.');
    }
    if (!input.shiftId) return;

    const result = await database.query<{ shiftStatus: string; branchId: number }>(
      `SELECT shift_status AS "shiftStatus",
              branch_id AS "branchId"
         FROM work_shift
        WHERE shift_id = $1
        FOR UPDATE`,
      [input.shiftId],
    );
    const shift = result.rows[0];
    if (!shift || shift.branchId !== branchId) {
      throw new BadRequestException('Ca làm không thuộc chi nhánh đã chọn.');
    }
    if (
      input.paymentMethod === 'CASH'
      && input.isDeductedFromShiftTill
      && shift.shiftStatus !== 'open'
    ) {
      throw new BadRequestException('Chi phí trừ két chỉ được gắn với ca đang mở.');
    }
  }

  private async resolvePaidBy(
    database: DatabaseClient,
    branchId: number,
    requestedEmployeeId: number | null | undefined,
    identity: AdminIdentity,
  ) {
    const employeeId = requestedEmployeeId === undefined
      ? identity.employeeId
      : requestedEmployeeId;
    if (employeeId === null) {
      return { employeeId: null, name: identity.employeeName };
    }
    const result = await database.query<{ employeeId: number; fullName: string }>(
      `SELECT employee_id AS "employeeId",
              full_name AS "fullName"
         FROM employee
        WHERE employee_id = $1
          AND branch_id = $2
          AND deleted_at IS NULL`,
      [employeeId, branchId],
    );
    const employee = result.rows[0];
    if (!employee) throw new BadRequestException('Nhân viên thanh toán không thuộc chi nhánh đã chọn.');
    return { employeeId: employee.employeeId, name: employee.fullName };
  }

  private async findByIdUsing(database: DatabaseClient, id: number) {
    const result = await database.query(
      `${expenseSelect}
       WHERE expense.expense_id = $1`,
      [id],
    );
    const expense = result.rows[0];
    if (!expense) throw new NotFoundException('Không tìm thấy chi phí.');
    return expense;
  }

  private getManagerBranchScope(identity: AdminIdentity) {
    if (identity.roleCode !== 'MANAGER') return null
    if (!Number.isInteger(identity.branchId) || identity.branchId === null || identity.branchId < 1) {
      throw new ForbiddenException('Tài khoản quản lý chưa được gán chi nhánh.')
    }
    return identity.branchId
  }
}
