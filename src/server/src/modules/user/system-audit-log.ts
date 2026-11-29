import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';

@Injectable()
export class SystemAuditLog {
  log_id!: number;
  branch_id!: number | null;
  employee_id!: number | null;
  action_type!: string;
  risk_level!: 'INFO' | 'WARNING' | 'DANGER';
  entity_name!: string | null;
  record_id!: string | null;
  description!: string;
  metadata_json!: Record<string, unknown> | null;
  created_at!: Date | string;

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

  async updateAuditLogStatus(
    logId: number,
    status: 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED',
    employeeId?: number,
  ) {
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
}
