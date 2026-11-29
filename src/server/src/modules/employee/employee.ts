import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { compare, hash } from 'bcryptjs';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient, TransactionalDatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateEmployeeDto, UpdateEmployeeDto } from './employee.dto.js';

const employeeSelect = `
  SELECT employee_id AS "employeeId",
         employee_code AS "employeeCode",
         role_id AS "roleId",
         branch_id AS "branchId",
         full_name AS "fullName",
         hourly_wage AS "hourlyWage",
         gender,
         dob,
         phone_number AS "phoneNumber",
         image_url AS "imageUrl",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM employee`;

const pinUniquenessLock = 687_341_921;

@Injectable()
export class Employee {
  employee_id!: number;
  employee_code!: string;
  role_id!: number | null;
  branch_id!: number | null;
  full_name!: string;
  hourly_wage!: number | string | null;
  gender!: 'male' | 'female' | 'other' | null;
  dob!: Date | string | null;
  phone_number!: string;
  pin_code!: string;
  image_url!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: TransactionalDatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${employeeSelect}
       WHERE deleted_at IS NULL
       ORDER BY employee_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${employeeSelect}
       WHERE employee_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Employee');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `${employeeSelect}
       WHERE employee_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Employee');
  }

  async create(input: CreateEmployeeDto) {
    return this.database.transaction(async (database) => {
      await this.lockPinAssignments(database);
      await this.assertPinIsUnique(database, input.pinCode);
      const hashedPin = await hash(input.pinCode, 10);
      const result = await database.query(
        `INSERT INTO employee (
           employee_code, role_id, branch_id, full_name, hourly_wage, gender, dob,
           phone_number, pin_code, image_url
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING employee_id AS "employeeId",
                   employee_code AS "employeeCode",
                   role_id AS "roleId",
                   branch_id AS "branchId",
                   full_name AS "fullName",
                   hourly_wage AS "hourlyWage",
                   gender,
                   dob,
                   phone_number AS "phoneNumber",
                   image_url AS "imageUrl",
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"`,
        [
          input.employeeCode,
          input.roleId,
          input.branchId ?? null,
          input.fullName,
          input.hourlyWage ?? null,
          input.gender ?? null,
          input.dob ?? null,
          input.phoneNumber,
          hashedPin,
          input.imageUrl ?? null,
        ],
      );
      return requireRow(result.rows, 'Employee');
    });
  }

  async update(code: string, input: UpdateEmployeeDto) {
    const pinCode = input.pinCode;
    if (pinCode !== undefined) {
      return this.database.transaction(async (database) => {
        await this.lockPinAssignments(database);
        const current = await database.query<{ employeeId: number }>(
          `SELECT employee_id AS "employeeId"
             FROM employee
            WHERE employee_code = $1 AND deleted_at IS NULL
            FOR UPDATE`,
          [code],
        );
        const employee = requireRow(current.rows, 'Employee');
        await this.assertPinIsUnique(database, pinCode, employee.employeeId);
        return this.updateRecord(database, code, input);
      });
    }

    return this.updateRecord(this.database, code, input);
  }

  private async updateRecord(database: DatabaseClient, code: string, input: UpdateEmployeeDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.roleId !== undefined) {
      fields.push(`role_id = $${paramIndex++}`);
      values.push(input.roleId);
    }
    if (input.branchId !== undefined) {
      fields.push(`branch_id = $${paramIndex++}`);
      values.push(input.branchId);
    }
    if (input.fullName !== undefined) {
      fields.push(`full_name = $${paramIndex++}`);
      values.push(input.fullName);
    }
    if (input.hourlyWage !== undefined) {
      fields.push(`hourly_wage = $${paramIndex++}`);
      values.push(input.hourlyWage);
    }
    if (input.phoneNumber !== undefined) {
      fields.push(`phone_number = $${paramIndex++}`);
      values.push(input.phoneNumber);
    }
    if (input.pinCode !== undefined) {
      fields.push(`pin_code = $${paramIndex++}`);
      values.push(await hash(input.pinCode, 10));
    }
    if (input.gender !== undefined) {
      fields.push(`gender = $${paramIndex++}`);
      values.push(input.gender);
    }
    if (input.dob !== undefined) {
      fields.push(`dob = $${paramIndex++}`);
      values.push(input.dob);
    }
    if (input.imageUrl !== undefined) {
      fields.push(`image_url = $${paramIndex++}`);
      values.push(input.imageUrl);
    }

    if (fields.length === 0) {
      return this.getByCode(code);
    }

    values.push(code);
    const result = await database.query(
      `UPDATE employee
          SET ${fields.join(', ')}
        WHERE employee_code = $${paramIndex} AND deleted_at IS NULL
        RETURNING employee_id AS "employeeId",
                  employee_code AS "employeeCode",
                  role_id AS "roleId",
                  branch_id AS "branchId",
                  full_name AS "fullName",
                  hourly_wage AS "hourlyWage",
                  gender,
                  dob,
                  phone_number AS "phoneNumber",
                  image_url AS "imageUrl",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Employee');
  }

  private async lockPinAssignments(database: DatabaseClient) {
    await database.query(
      'SELECT pg_advisory_xact_lock($1::bigint)',
      [pinUniquenessLock],
    );
  }

  private async assertPinIsUnique(
    database: DatabaseClient,
    pinCode: string,
    excludedEmployeeId?: number,
  ) {
    const result = await database.query<{ pinHash: string }>(
      `SELECT pin_code AS "pinHash"
         FROM employee
        WHERE deleted_at IS NULL
          AND ($1::int IS NULL OR employee_id <> $1)`,
      [excludedEmployeeId ?? null],
    );

    for (const employee of result.rows) {
      if (await compare(pinCode, employee.pinHash)) {
        throw new ConflictException('Mã PIN đã được cấp cho nhân viên khác.');
      }
    }
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE employee
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE employee_code = $1 AND deleted_at IS NULL
        RETURNING employee_id AS "employeeId",
                  employee_code AS "employeeCode",
                  full_name AS "fullName",
                  phone_number AS "phoneNumber",
                  deleted_at AS "deletedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Employee');
  }
}
