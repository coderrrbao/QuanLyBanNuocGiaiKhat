import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateUserDto, UpdateUserDto } from './user.dto.js';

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
export class UserRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAuditLogs(branchId?: number) {
    const result = await this.database.query(
      `SELECT log.log_id AS "logId",
              log.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              branch.branch_code AS "branchCode",
              log.employee_id AS "employeeId",
              employee.employee_code AS "employeeCode",
              COALESCE(employee.full_name, log.entity_name, 'Hệ thống') AS "employeeName",
              log.action_type AS "actionType",
              log.risk_level AS "riskLevel",
              log.entity_name AS "entityName",
              log.record_id AS "recordId",
              log.description,
              log.metadata_json AS "metadataJson",
              COALESCE(log.metadata_json ->> 'status', 'UNVERIFIED') AS "verificationStatus",
              log.created_at AS "createdAt"
         FROM system_audit_log log
         LEFT JOIN branch ON branch.branch_id = log.branch_id
         LEFT JOIN employee ON employee.employee_id = log.employee_id
        WHERE ($1::int IS NULL OR log.branch_id = $1)
        ORDER BY log.created_at DESC, log.log_id DESC
        LIMIT 500`,
      [branchId ?? null],
    );
    return result.rows;
  }

  async updateAuditLogStatus(logId: number, status: 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED', employeeId?: number) {
    const result = await this.database.query(
      `WITH updated AS (
         UPDATE system_audit_log
            SET metadata_json = COALESCE(metadata_json, '{}'::jsonb)
                              || jsonb_build_object('status', $2::text)
          WHERE log_id = $1
         RETURNING log_id, employee_id
       )
       UPDATE "user" account
          SET is_active = FALSE,
              updated_at = CURRENT_TIMESTAMP
         FROM updated
        WHERE $2 = 'LOCKED'
          AND account.employee_id = COALESCE(updated.employee_id, $3)
          AND account.deleted_at IS NULL
       RETURNING (SELECT log_id FROM updated) AS "logId"`,
      [logId, status, employeeId ?? null],
    );
    if (result.rows.length === 0) {
      const logResult = await this.database.query(
        `UPDATE system_audit_log
            SET metadata_json = COALESCE(metadata_json, '{}'::jsonb)
                              || jsonb_build_object('status', $2::text)
          WHERE log_id = $1
         RETURNING log_id AS "logId"`,
        [logId, status],
      );
      return requireRow(logResult.rows, 'Audit log');
    }
    return requireRow(result.rows, 'Audit log');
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
