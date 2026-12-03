import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { createHash } from 'node:crypto';
import jwt from 'jsonwebtoken';
import env from '../../../config/environment.js';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type { AdminLoginDto } from '../auth/admin-login.dto.js';
import type { PosLoginDto } from '../auth/pos-login.dto.js';
import { CreateUserDto, UpdateUserDto } from './user.dto.js';

interface AdminLoginRecord {
  userId: number;
  username: string;
  displayName: string;
  employeeId: number | null;
  employeeCode: string | null;
  employeeName: string | null;
  branchId: number | null;
  branchName: string | null;
  roleCode: string;
  passwordHash: string;
}

interface PosLoginRecord {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  branchId: number;
  branchCode: string;
  branchName: string;
  roleCode: string;
  pinHash: string;
}

interface PosShiftScheduleRecord {
  scheduleId: number;
  shiftName: string;
  startTime: string;
  endTime: string;
}

const accountSelect = `
  SELECT u.user_id AS "userId",
         u.username,
         COALESCE(NULLIF(u.display_name, 'Admin'), e.full_name, u.display_name) AS "displayName",
         u.employee_id AS "employeeId",
         e.employee_code AS "employeeCode",
         e.full_name AS "employeeName",
         e.branch_id AS "branchId",
         b.branch_name AS "branchName",
         u.role_id AS "roleId",
         r.role_code AS "roleCode",
         r.role_name AS "roleName",
         u.is_active AS "isActive",
         u.created_at AS "createdAt",
         u.updated_at AS "updatedAt"
    FROM "user" u
    JOIN role r ON r.role_id = u.role_id
    LEFT JOIN employee e ON e.employee_id = u.employee_id
    LEFT JOIN branch b ON b.branch_id = e.branch_id`;

@Injectable()
export class User {
  user_id!: number;
  employee_id!: number | null;
  role_id!: number;
  username!: string;
  password_hash!: string;
  display_name!: string;
  is_active!: boolean;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async loginAdmin(input: AdminLoginDto) {
    const user = await this.findAdminByIdentifier(input.identifier);
    if (!user || !(await compare(input.pinCode, user.passwordHash))) {
      throw new UnauthorizedException('Tên đăng nhập hoặc PIN không chính xác.');
    }

    const roleCode = user.roleCode.toUpperCase();
    const isAdmin = roleCode === 'ADMIN';
    const isManager = roleCode === 'MANAGER';
    if (!isAdmin && !isManager) {
      throw new UnauthorizedException('Tài khoản không có quyền truy cập trang quản trị.');
    }
    if (isManager && (user.employeeId === null || user.branchId === null)) {
      throw new UnauthorizedException('Tài khoản quản lý phải được gán nhân viên và chi nhánh.');
    }
    if (!env.jwtSecret) {
      throw new ServiceUnavailableException('Chưa cấu hình JWT_SECRET.');
    }

    const admin = {
      userId: user.userId,
      username: user.username,
      displayName: isManager
        ? user.employeeName ?? user.displayName
        : user.employeeId && user.displayName === 'Admin' ? 'Admin' : user.displayName,
      employeeId: user.employeeId,
      employeeCode: user.employeeCode,
      branchId: user.branchId,
      branchName: user.branchName,
      roleCode: isManager ? 'MANAGER' : 'ADMIN',
    };

    return {
      token: jwt.sign(admin, env.jwtSecret, { expiresIn: '8h' }),
      admin,
    };
  }

  async loginPos(input: PosLoginDto, clientAddress: string, requestBranchCode: string) {
    const branchCode = requestBranchCode.trim().toUpperCase();
    if (!branchCode) {
      throw new BadRequestException('Máy POS chưa được cấu hình mã chi nhánh.');
    }

    const clientKey = createHash('sha256').update(clientAddress).digest('hex');
    if (!(await this.recordPosLoginAttempt(clientKey, 10))) {
      throw new HttpException(
        'Đã vượt quá 10 lần thử đăng nhập trong một phút. Vui lòng thử lại sau.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const candidates = await this.findPosEmployees(branchCode);
    const matchedEmployees = (await Promise.all(
      candidates.map(async candidate => (
        await compare(input.pinCode, candidate.pinHash) ? candidate : undefined
      )),
    )).filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== undefined);
    if (matchedEmployees.length > 1) {
      throw new ConflictException('Mã PIN đang bị trùng; vui lòng yêu cầu quản lý gán mã PIN duy nhất.');
    }

    const employee = matchedEmployees[0];
    if (!employee) throw new UnauthorizedException('Mã PIN không chính xác.');
    await this.clearPosLoginAttempts(clientKey);
    const schedules = await this.findAssignedSchedules(employee.employeeId, employee.branchId);
    if (schedules.length === 0) {
      throw new ForbiddenException('Hiện tại bạn không có lịch làm việc hôm nay. Vui lòng liên hệ quản lý.');
    }
    if (!env.jwtSecret) {
      throw new ServiceUnavailableException('Chưa cấu hình JWT_SECRET.');
    }

    const posEmployee = {
      employeeId: employee.employeeId,
      employeeCode: employee.employeeCode,
      employeeName: employee.employeeName,
      branchId: employee.branchId,
      branchCode: employee.branchCode,
      branchName: employee.branchName,
      roleCode: employee.roleCode,
      platform: 'POS',
    };
    return {
      token: jwt.sign(posEmployee, env.jwtSecret, { expiresIn: '8h' }),
      employee: { ...posEmployee, schedules },
    };
  }

  private async findAdminByIdentifier(identifier: string) {
    const result = await this.database.query<AdminLoginRecord>(
      `SELECT u.user_id AS "userId",
              u.username,
              u.display_name AS "displayName",
              e.employee_id AS "employeeId",
              e.employee_code AS "employeeCode",
              e.full_name AS "employeeName",
              e.branch_id AS "branchId",
              b.branch_name AS "branchName",
              r.role_code AS "roleCode",
              u.password_hash AS "passwordHash"
         FROM "user" u
         JOIN role r ON r.role_id = u.role_id
         LEFT JOIN employee e ON e.employee_id = u.employee_id
         LEFT JOIN branch b ON b.branch_id = e.branch_id
        WHERE u.username = $1
          AND u.is_active = TRUE
          AND u.deleted_at IS NULL
          AND r.deleted_at IS NULL
          AND UPPER(r.role_code) IN ('ADMIN', 'MANAGER')
          AND (
            UPPER(r.role_code) <> 'MANAGER'
            OR (
              e.employee_id IS NOT NULL
              AND e.deleted_at IS NULL
              AND b.branch_id IS NOT NULL
              AND b.is_active = TRUE
              AND b.deleted_at IS NULL
            )
          )
        LIMIT 1`,
      [identifier],
    );
    return result.rows[0];
  }

  private async findPosEmployees(branchCode: string) {
    const result = await this.database.query<PosLoginRecord>(
      `SELECT employee.employee_id AS "employeeId",
              employee.employee_code AS "employeeCode",
              employee.full_name AS "employeeName",
              branch.branch_id AS "branchId",
              branch.branch_code AS "branchCode",
              branch.branch_name AS "branchName",
              role.role_code AS "roleCode",
              employee.pin_code AS "pinHash"
         FROM employee
         JOIN role ON role.role_id = employee.role_id
         JOIN branch ON branch.branch_id = employee.branch_id
        WHERE employee.deleted_at IS NULL
          AND UPPER(role.role_code) = 'STAFF'
          AND role.allowed_platform = 'POS'
          AND role.deleted_at IS NULL
          AND branch.is_active = TRUE
          AND branch.deleted_at IS NULL
          AND UPPER(branch.branch_code) = $1
        ORDER BY employee.employee_id`,
      [branchCode],
    );
    return result.rows;
  }

  private async findAssignedSchedules(employeeId: number, branchId: number) {
    const result = await this.database.query<PosShiftScheduleRecord>(
      `SELECT schedule.schedule_id AS "scheduleId",
              schedule.shift_name AS "shiftName",
              TO_CHAR(schedule.start_time, 'HH24:MI') AS "startTime",
              TO_CHAR(schedule.end_time, 'HH24:MI') AS "endTime"
         FROM shift_schedule schedule
        WHERE schedule.employee_id = $1
          AND schedule.branch_id = $2
          AND schedule.work_date = CURRENT_DATE
          AND schedule.schedule_status = 'assigned'
        ORDER BY schedule.start_time, schedule.schedule_id`,
      [employeeId, branchId],
    );
    return result.rows;
  }

  private async recordPosLoginAttempt(clientKey: string, limit: number) {
    const result = await this.database.query(
      `INSERT INTO pos_pin_login_attempt (client_key, failed_attempts)
       VALUES ($1, 1)
       ON CONFLICT (client_key) DO UPDATE
         SET failed_attempts = CASE
               WHEN pos_pin_login_attempt.updated_at
                 <= CURRENT_TIMESTAMP - INTERVAL '1 minute' THEN 1
               ELSE pos_pin_login_attempt.failed_attempts + 1
             END,
             locked_until = NULL,
             updated_at = CURRENT_TIMESTAMP
        WHERE pos_pin_login_attempt.updated_at
                <= CURRENT_TIMESTAMP - INTERVAL '1 minute'
           OR pos_pin_login_attempt.failed_attempts < $2
       RETURNING client_key`,
      [clientKey, limit],
    );
    return result.rows.length > 0;
  }

  private async clearPosLoginAttempts(clientKey: string) {
    await this.database.query(
      'DELETE FROM pos_pin_login_attempt WHERE client_key = $1',
      [clientKey],
    );
  }

  async findAll() {
    const result = await this.database.query(
      `${accountSelect}
       WHERE u.deleted_at IS NULL
       ORDER BY u.user_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${accountSelect}
       WHERE u.user_id = $1 AND u.deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'User account');
  }

  async create(input: CreateUserDto) {
    await this.validateManagerAccount(input.roleId, input.employeeId ?? null);
    const passwordHash = await hash(input.pinCode, 12);
    try {
      const result = await this.database.query(
        `INSERT INTO "user" (username, password_hash, role_id, employee_id, display_name, is_active)
         VALUES (
           $1, $2, $3, $4,
           COALESCE($5, (SELECT full_name FROM employee WHERE employee_id = $4), 'Admin'),
           COALESCE($6, TRUE)
         )
         RETURNING user_id AS "userId"`,
        [
          input.username,
          passwordHash,
          input.roleId,
          input.employeeId ?? null,
          input.displayName ?? null,
          input.isActive ?? null,
        ],
      );
      return this.getById(Number(requireRow(result.rows, 'User account').userId));
    } catch (error) {
      this.throwIfUniqueViolation(error);
      throw error;
    }
  }

  async update(id: number, input: UpdateUserDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.username !== undefined) {
      fields.push(`username = $${paramIndex++}`);
      values.push(input.username);
    }
    if (input.roleId !== undefined) {
      fields.push(`role_id = $${paramIndex++}`);
      values.push(input.roleId);
    }
    if (input.employeeId !== undefined) {
      fields.push(`employee_id = $${paramIndex++}`);
      values.push(input.employeeId);
    }
    if (input.displayName !== undefined) {
      fields.push(`display_name = $${paramIndex++}`);
      values.push(input.displayName);
    }
    if (input.pinCode !== undefined) {
      fields.push(`password_hash = $${paramIndex++}`);
      values.push(await hash(input.pinCode, 12));
    }
    if (input.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(input.isActive);
    }

    if (fields.length === 0) {
      return this.getById(id);
    }

    try {
      const currentResult = await this.database.query<{
        roleId: number;
        employeeId: number | null;
      }>(
        `SELECT role_id AS "roleId", employee_id AS "employeeId"
           FROM "user"
          WHERE user_id = $1 AND deleted_at IS NULL`,
        [id],
      );
      const current = requireRow(currentResult.rows, 'User account');
      await this.validateManagerAccount(
        input.roleId ?? current.roleId,
        input.employeeId !== undefined ? input.employeeId : current.employeeId,
      );
      const result = await this.database.query(
        `UPDATE "user"
            SET ${fields.join(', ')}
          WHERE user_id = $${paramIndex}
            AND deleted_at IS NULL
          RETURNING user_id AS "userId"`,
        [...values, id],
      );
      requireRow(result.rows, 'User account');
      return this.getById(id);
    } catch (error) {
      this.throwIfUniqueViolation(error);
      throw error;
    }
  }

  async delete(id: number) {
    const result = await this.database.query(
      `UPDATE "user"
          SET deleted_at = CURRENT_TIMESTAMP, is_active = FALSE
        WHERE user_id = $1 AND deleted_at IS NULL
        RETURNING user_id AS "userId"`,
      [id],
    );
    return requireRow(result.rows, 'User account');
  }

  private async validateManagerAccount(
    roleId: number,
    employeeId: number | null | undefined,
  ) {
    const result = await this.database.query<{
      accountRoleCode: string;
      employeeRoleCode: string | null;
      branchId: number | null;
      branchActive: boolean | null;
    }>(
      `SELECT UPPER(account_role.role_code) AS "accountRoleCode",
              UPPER(employee_role.role_code) AS "employeeRoleCode",
              employee.branch_id AS "branchId",
              branch.is_active AS "branchActive"
         FROM role account_role
         LEFT JOIN employee
           ON employee.employee_id = $2
          AND employee.deleted_at IS NULL
         LEFT JOIN role employee_role
           ON employee_role.role_id = employee.role_id
          AND employee_role.deleted_at IS NULL
         LEFT JOIN branch
           ON branch.branch_id = employee.branch_id
          AND branch.deleted_at IS NULL
        WHERE account_role.role_id = $1
          AND account_role.deleted_at IS NULL`,
      [roleId, employeeId ?? null],
    );
    const assignment = result.rows[0];
    if (!assignment) {
      throw new BadRequestException('Vai trò tài khoản không hợp lệ.');
    }
    if (assignment.accountRoleCode !== 'MANAGER') return;
    if (employeeId === null || employeeId === undefined) {
      throw new BadRequestException('Tài khoản quản lý phải được gắn với hồ sơ quản lý cửa hàng.');
    }
    if (assignment.employeeRoleCode !== 'MANAGER') {
      throw new BadRequestException('Chỉ có thể cấp tài khoản quản lý cho hồ sơ quản lý cửa hàng.');
    }
    if (assignment.branchId === null || assignment.branchActive !== true) {
      throw new BadRequestException('Hồ sơ quản lý phải được gán vào một chi nhánh đang hoạt động.');
    }
  }

  private throwIfUniqueViolation(error: unknown): void {
    if (
      typeof error === 'object'
      && error !== null
      && 'code' in error
      && error.code === '23505'
    ) {
      throw new ConflictException('Tên đăng nhập hoặc nhân viên đã được liên kết với tài khoản khác.');
    }
  }
}
