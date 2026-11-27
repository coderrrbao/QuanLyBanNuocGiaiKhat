import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';

@Injectable()
export class PayrollRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findMonthly(month: string) {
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
}
