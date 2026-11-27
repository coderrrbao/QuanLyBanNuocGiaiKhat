import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';

export interface AdminLoginRecord {
  userId: number;
  username: string;
  displayName: string;
  employeeId: number | null;
  employeeCode: string | null;
  employeeName: string | null;
  branchId: number | null;
  branchName: string | null;
  roleName: string;
  roleCode: string;
  passwordHash: string;
}

export interface PosLoginRecord {
  employeeId: number;
  employeeCode: string;
  employeeName: string;
  branchId: number;
  branchCode: string;
  branchName: string;
  roleCode: string;
  pinHash: string;
}

export interface PosShiftScheduleRecord {
  scheduleId: number;
  shiftName: string;
  startTime: string;
  endTime: string;
}

@Injectable()
export class AuthRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAdminByIdentifier(identifier: string): Promise<AdminLoginRecord | undefined> {
    const result = await this.database.query<AdminLoginRecord>(
      `SELECT u.user_id AS "userId",
              u.username,
              u.display_name AS "displayName",
              e.employee_id AS "employeeId",
              e.employee_code AS "employeeCode",
              e.full_name AS "employeeName",
              e.branch_id AS "branchId",
              b.branch_name AS "branchName",
              r.role_name AS "roleName",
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

  async findPosEmployees(branchCode: string): Promise<PosLoginRecord[]> {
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

  async findAssignedSchedules(employeeId: number, branchId: number): Promise<PosShiftScheduleRecord[]> {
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

  async recordPosLoginAttempt(clientKey: string, limit: number): Promise<boolean> {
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

  async clearPosLoginAttempts(clientKey: string): Promise<void> {
    await this.database.query(
      'DELETE FROM pos_pin_login_attempt WHERE client_key = $1',
      [clientKey],
    );
  }
}
