import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../../database/database.module.js';
import type { DatabaseClient } from '../../../database/database.types.js';
import { requireRow } from '../../../database/repositories/repository.helpers.js';
import type { CreateShiftScheduleDto } from './dto/create-shift-schedule.dto.js';
import type { ShiftScheduleQueryDto } from './dto/shift-schedule-query.dto.js';
import type { UpdateShiftScheduleDto } from './dto/update-shift-schedule.dto.js';

const scheduleSelect = `
  SELECT schedule.schedule_id AS "scheduleId",
         schedule.schedule_code AS "scheduleCode",
         schedule.branch_id AS "branchId",
         branch.branch_name AS "branchName",
         schedule.employee_id AS "employeeId",
         employee.employee_code AS "employeeCode",
         employee.full_name AS "employeeName",
         TO_CHAR(schedule.work_date, 'YYYY-MM-DD') AS "workDate",
         schedule.shift_name AS "shiftName",
         schedule.assigned_role AS "assignedRole",
         schedule.start_time AS "startTime",
         schedule.end_time AS "endTime",
         schedule.schedule_status AS "scheduleStatus",
         schedule.note,
         schedule.created_at AS "createdAt",
         schedule.updated_at AS "updatedAt"
    FROM shift_schedule schedule
    JOIN branch ON branch.branch_id = schedule.branch_id
    JOIN employee ON employee.employee_id = schedule.employee_id`;

@Injectable()
export class ShiftSchedule {
  schedule_id!: number;
  schedule_code!: string;
  branch_id!: number;
  employee_id!: number;
  work_date!: Date | string;
  shift_name!: string;
  assigned_role!: string;
  start_time!: string;
  end_time!: string;
  schedule_status!: 'assigned' | 'completed' | 'absent' | 'cancelled';
  note!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll(query: ShiftScheduleQueryDto) {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
    const result = await this.database.query(
      `${scheduleSelect}
       WHERE ($1::int IS NULL OR schedule.branch_id = $1)
         AND ($2::int IS NULL OR schedule.employee_id = $2)
         AND ($3::date IS NULL OR schedule.work_date >= $3)
         AND ($4::date IS NULL OR schedule.work_date <= $4)
         AND ($5::varchar IS NULL OR schedule.schedule_status = $5)
       ORDER BY schedule.work_date, schedule.start_time, employee.full_name`,
      [
        query.branchId ?? null,
        query.employeeId ?? null,
        query.fromDate ?? null,
        query.toDate ?? null,
        query.scheduleStatus ?? null,
      ],
    );
    return result.rows;
  }

  async findMonthlyPayroll(month: string) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
      throw new BadRequestException('month must use YYYY-MM format.');
    }
    const result = await this.database.query(
      `WITH monthly_schedules AS (
         SELECT schedule.employee_id,
                COUNT(*)::int AS shift_count,
                COALESCE(
                  SUM(
                    EXTRACT(
                      EPOCH FROM (
                        schedule.work_date + schedule.end_time
                        + CASE
                            WHEN schedule.end_time <= schedule.start_time
                              THEN INTERVAL '1 day'
                            ELSE INTERVAL '0 days'
                          END
                        - (schedule.work_date + schedule.start_time)
                      )
                    ) / 3600
                  ),
                  0
                ) AS scheduled_hours
           FROM shift_schedule schedule
          WHERE schedule.work_date >= $1::date
            AND schedule.work_date < ($1::date + INTERVAL '1 month')::date
            AND schedule.schedule_status = 'completed'
          GROUP BY schedule.employee_id
       )
       SELECT employee.employee_id AS "employeeId",
              employee.employee_code AS "employeeCode",
              employee.full_name AS "employeeName",
              branch.branch_name AS "branchName",
              employee.hourly_wage AS "hourlyWage",
              COALESCE(monthly.shift_count, 0) AS "shiftCount",
              COALESCE(monthly.scheduled_hours, 0) AS "scheduledHours",
              CASE
                WHEN employee.hourly_wage IS NULL THEN NULL
                ELSE ROUND(
                  COALESCE(monthly.scheduled_hours, 0) * employee.hourly_wage,
                  2
                )
              END AS "totalPay"
         FROM employee
         LEFT JOIN branch ON branch.branch_id = employee.branch_id
         LEFT JOIN monthly_schedules monthly
           ON monthly.employee_id = employee.employee_id
        WHERE employee.deleted_at IS NULL
        ORDER BY branch.branch_name NULLS LAST, employee.full_name`,
      [`${month}-01`],
    );
    return result.rows;
  }

  async findByEmployee(employeeId: number) {
    const result = await this.database.query(
      `${scheduleSelect}
       WHERE schedule.employee_id = $1
       ORDER BY schedule.work_date DESC, schedule.start_time DESC`,
      [employeeId],
    );
    return result.rows;
  }

  async findById(id: number) {
    const result = await this.database.query(
      `${scheduleSelect}
       WHERE schedule.schedule_id = $1`,
      [id],
    );
    return requireRow(result.rows, 'Shift schedule');
  }

  async create(input: CreateShiftScheduleDto) {
    if (input.startTime === input.endTime) {
      throw new BadRequestException('A scheduled shift must have a non-zero duration.');
    }
    const scheduleCode = `SCH-${randomUUID()}`;
    const result = await this.database.query(
      `WITH eligible_assignment AS (
         SELECT branch.branch_id, branch.branch_name, employee.employee_id,
                employee.employee_code, employee.full_name
           FROM branch
           JOIN employee
             ON employee.employee_id = $3
            AND employee.branch_id = branch.branch_id
            AND employee.deleted_at IS NULL
          WHERE branch.branch_id = $2
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
            AND $7::time <> $8::time
            AND NOT EXISTS (
              SELECT 1
                FROM shift_schedule existing
               WHERE existing.employee_id = employee.employee_id
                 AND existing.schedule_status <> 'cancelled'
                 AND (existing.work_date + existing.start_time) <
                     ($4::date + $8::time
                       + CASE WHEN $8::time <= $7::time
                              THEN INTERVAL '1 day' ELSE INTERVAL '0' END)
                 AND ($4::date + $7::time) <
                     (existing.work_date + existing.end_time
                       + CASE WHEN existing.end_time <= existing.start_time
                              THEN INTERVAL '1 day' ELSE INTERVAL '0' END)
            )
       ),
       inserted_schedule AS (
         INSERT INTO shift_schedule (
           schedule_code, branch_id, employee_id, work_date, shift_name,
           assigned_role, start_time, end_time, schedule_status, note
         )
         SELECT $1, eligible.branch_id, eligible.employee_id, $4::date,
                $5, $6, $7::time, $8::time, 'assigned', NULLIF($9::text, '')
           FROM eligible_assignment eligible
         RETURNING schedule_id, schedule_code, branch_id, employee_id,
                   work_date, shift_name, assigned_role, start_time, end_time,
                   schedule_status, note, created_at, updated_at
       )
       SELECT schedule.schedule_id AS "scheduleId",
              schedule.schedule_code AS "scheduleCode",
              schedule.branch_id AS "branchId",
              eligible.branch_name AS "branchName",
              schedule.employee_id AS "employeeId",
              eligible.employee_code AS "employeeCode",
              eligible.full_name AS "employeeName",
              TO_CHAR(schedule.work_date, 'YYYY-MM-DD') AS "workDate",
              schedule.shift_name AS "shiftName",
              schedule.assigned_role AS "assignedRole",
              schedule.start_time AS "startTime",
              schedule.end_time AS "endTime",
              schedule.schedule_status AS "scheduleStatus",
              schedule.note,
              schedule.created_at AS "createdAt",
              schedule.updated_at AS "updatedAt"
         FROM inserted_schedule schedule
         JOIN eligible_assignment eligible ON TRUE`,
      [
        scheduleCode,
        input.branchId,
        input.employeeId,
        input.workDate,
        input.shiftName,
        input.assignedRole,
        input.startTime,
        input.endTime,
        input.note ?? null,
      ],
    );
    const schedule = result.rows[0];
    if (!schedule) {
      throw new BadRequestException(
        'Không thể tạo lịch: chi nhánh/nhân viên không hợp lệ hoặc nhân viên đã có lịch trùng giờ.',
      );
    }
    return schedule;
  }

  async update(id: number, input: UpdateShiftScheduleDto) {
    if (
      input.startTime !== undefined
      && input.endTime !== undefined
      && input.startTime === input.endTime
    ) {
      throw new BadRequestException('A scheduled shift must have a non-zero duration.');
    }
    const result = await this.database.query(
      `WITH current_schedule AS MATERIALIZED (
         SELECT schedule.*
           FROM shift_schedule schedule
          WHERE schedule.schedule_id = $1
          FOR UPDATE
       ),
       effective_schedule AS (
         SELECT current.schedule_id,
                branch.branch_id,
                branch.branch_name,
                employee.employee_id,
                employee.employee_code,
                employee.full_name,
                COALESCE($4::date, current.work_date) AS work_date,
                COALESCE($5::varchar, current.shift_name) AS shift_name,
                COALESCE($6::varchar, current.assigned_role) AS assigned_role,
                COALESCE($7::time, current.start_time) AS start_time,
                COALESCE($8::time, current.end_time) AS end_time,
                COALESCE($9::varchar, current.schedule_status) AS schedule_status,
                CASE WHEN $10::boolean THEN $11::text ELSE current.note END AS note
           FROM current_schedule current
           JOIN branch
             ON branch.branch_id = COALESCE($2::int, current.branch_id)
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
           JOIN employee
             ON employee.employee_id = COALESCE($3::int, current.employee_id)
            AND employee.branch_id = branch.branch_id
            AND employee.deleted_at IS NULL
          WHERE COALESCE($7::time, current.start_time) <>
                COALESCE($8::time, current.end_time)
            AND (
              COALESCE($9::varchar, current.schedule_status) = 'cancelled'
              OR NOT EXISTS (
              SELECT 1
                FROM shift_schedule existing
               WHERE existing.schedule_id <> current.schedule_id
                 AND existing.employee_id = employee.employee_id
                 AND existing.schedule_status <> 'cancelled'
                 AND (existing.work_date + existing.start_time) <
                     (COALESCE($4::date, current.work_date)
                       + COALESCE($8::time, current.end_time)
                       + CASE
                           WHEN COALESCE($8::time, current.end_time)
                                <= COALESCE($7::time, current.start_time)
                           THEN INTERVAL '1 day' ELSE INTERVAL '0'
                         END)
                 AND (COALESCE($4::date, current.work_date)
                       + COALESCE($7::time, current.start_time)) <
                     (existing.work_date + existing.end_time
                       + CASE WHEN existing.end_time <= existing.start_time
                              THEN INTERVAL '1 day' ELSE INTERVAL '0' END)
              )
            )
       ),
       updated_schedule AS (
         UPDATE shift_schedule schedule
            SET branch_id = effective.branch_id,
                employee_id = effective.employee_id,
                work_date = effective.work_date,
                shift_name = effective.shift_name,
                assigned_role = effective.assigned_role,
                start_time = effective.start_time,
                end_time = effective.end_time,
                schedule_status = effective.schedule_status,
                note = effective.note
           FROM effective_schedule effective
          WHERE schedule.schedule_id = effective.schedule_id
         RETURNING schedule.schedule_id, schedule.schedule_code,
                   schedule.branch_id, schedule.employee_id,
                   schedule.work_date, schedule.shift_name,
                   schedule.assigned_role, schedule.start_time,
                   schedule.end_time, schedule.schedule_status,
                   schedule.note, schedule.created_at, schedule.updated_at
       )
       SELECT schedule.schedule_id AS "scheduleId",
              schedule.schedule_code AS "scheduleCode",
              schedule.branch_id AS "branchId",
              effective.branch_name AS "branchName",
              schedule.employee_id AS "employeeId",
              effective.employee_code AS "employeeCode",
              effective.full_name AS "employeeName",
              TO_CHAR(schedule.work_date, 'YYYY-MM-DD') AS "workDate",
              schedule.shift_name AS "shiftName",
              schedule.assigned_role AS "assignedRole",
              schedule.start_time AS "startTime",
              schedule.end_time AS "endTime",
              schedule.schedule_status AS "scheduleStatus",
              schedule.note,
              schedule.created_at AS "createdAt",
              schedule.updated_at AS "updatedAt"
         FROM updated_schedule schedule
         JOIN effective_schedule effective
           ON effective.schedule_id = schedule.schedule_id`,
      [
        id,
        input.branchId ?? null,
        input.employeeId ?? null,
        input.workDate ?? null,
        input.shiftName ?? null,
        input.assignedRole ?? null,
        input.startTime ?? null,
        input.endTime ?? null,
        input.scheduleStatus ?? null,
        input.note !== undefined,
        input.note ?? null,
      ],
    );
    const schedule = result.rows[0];
    if (schedule) return schedule;

    const existing = await this.database.query(
      'SELECT 1 FROM shift_schedule WHERE schedule_id = $1',
      [id],
    );
    if (existing.rows.length === 0) {
      throw new NotFoundException('Shift schedule not found');
    }
    throw new BadRequestException(
      'Không thể cập nhật lịch: nhân viên không thuộc chi nhánh, thời gian trùng lịch khác hoặc thời lượng ca bằng 0.',
    );
  }

  async delete(id: number) {
    const result = await this.database.query(
      `DELETE FROM shift_schedule
        WHERE schedule_id = $1
      RETURNING schedule_id AS "scheduleId",
                schedule_code AS "scheduleCode",
                schedule_status AS "scheduleStatus"`,
      [id],
    );
    return requireRow(result.rows, 'Shift schedule');
  }
}
