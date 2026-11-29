import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateBranchDto, UpdateBranchDto } from './branch.dto.js';

@Injectable()
export class Branch {
  branch_id!: number;
  branch_code!: string;
  branch_name!: string;
  phone_number!: string | null;
  default_initial_balance!: number | string;
  opening_time!: string;
  closing_time!: string;
  address!: string;
  is_central_hub!: boolean;
  is_active!: boolean;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(
    @Inject(DATABASE) private readonly database: DatabaseClient,
  ) {}

  async findAll() {
    const result = await this.database.query(
      `SELECT 
        branch_id AS "branchId",
        branch_code AS "branchCode",
        branch_name AS "branchName",
        phone_number AS "phoneNumber",
        default_initial_balance AS "defaultInitialBalance",
        opening_time AS "openingTime",
        closing_time AS "closingTime",
        address,
        is_central_hub AS "isCentralHub",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
       FROM branch 
      WHERE deleted_at IS NULL 
      ORDER BY branch_id ASC`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `SELECT 
        branch_id AS "branchId",
        branch_code AS "branchCode",
        branch_name AS "branchName",
        phone_number AS "phoneNumber",
        default_initial_balance AS "defaultInitialBalance",
        opening_time AS "openingTime",
        closing_time AS "closingTime",
        address,
        is_central_hub AS "isCentralHub",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
       FROM branch 
      WHERE branch_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Branch');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `SELECT 
        branch_id AS "branchId",
        branch_code AS "branchCode",
        branch_name AS "branchName",
        phone_number AS "phoneNumber",
        default_initial_balance AS "defaultInitialBalance",
        opening_time AS "openingTime",
        closing_time AS "closingTime",
        address,
        is_central_hub AS "isCentralHub",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"
       FROM branch 
      WHERE branch_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Branch');
  }

  async create(input: CreateBranchDto) {
    const result = await this.database.query(
      `INSERT INTO branch (
        branch_code,
        branch_name,
        phone_number,
        default_initial_balance,
        opening_time,
        closing_time,
        address,
        is_central_hub,
        is_active
      ) VALUES (
        $1, $2, $3, 
        COALESCE($4, 0), 
        COALESCE($5::time, '07:00:00'::time), 
        COALESCE($6::time, '22:00:00'::time), 
        $7, 
        COALESCE($8, FALSE), 
        COALESCE($9, FALSE)
      ) 
      RETURNING 
        branch_id AS "branchId",
        branch_code AS "branchCode",
        branch_name AS "branchName",
        phone_number AS "phoneNumber",
        default_initial_balance AS "defaultInitialBalance",
        opening_time AS "openingTime",
        closing_time AS "closingTime",
        address,
        is_central_hub AS "isCentralHub",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"`,
      [
        input.branchCode,
        input.name,
        input.phoneNumber ?? null,
        input.defaultInitialBalance,
        input.openingTime,
        input.closingTime,
        input.address,
        input.isCentralHub,
        input.isActive,
      ],
    );

    return requireRow(result.rows, 'Branch');
  }

  async update(code: string, input: UpdateBranchDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.branchCode !== undefined) {
      fields.push(`branch_code = $${paramIndex++}`);
      values.push(input.branchCode);
    }
    if (input.name !== undefined) {
      fields.push(`branch_name = $${paramIndex++}`);
      values.push(input.name);
    }
    if (input.phoneNumber !== undefined) {
      fields.push(`phone_number = $${paramIndex++}`);
      values.push(input.phoneNumber);
    }
    if (input.defaultInitialBalance !== undefined) {
      fields.push(`default_initial_balance = $${paramIndex++}`);
      values.push(input.defaultInitialBalance);
    }
    if (input.openingTime !== undefined) {
      fields.push(`opening_time = $${paramIndex++}`);
      values.push(input.openingTime);
    }
    if (input.closingTime !== undefined) {
      fields.push(`closing_time = $${paramIndex++}`);
      values.push(input.closingTime);
    }
    if (input.address !== undefined) {
      fields.push(`address = $${paramIndex++}`);
      values.push(input.address);
    }
    if (input.isCentralHub !== undefined) {
      fields.push(`is_central_hub = $${paramIndex++}`);
      values.push(input.isCentralHub);
    }
    if (input.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(input.isActive);
    }

    if (fields.length === 0) {
      return this.getByCode(code);
    }

    values.push(code);
    const codeParamIndex = paramIndex;

    const result = await this.database.query(
      `UPDATE branch 
          SET ${fields.join(', ')} 
        WHERE branch_code = $${codeParamIndex} AND deleted_at IS NULL 
        RETURNING 
          branch_id AS "branchId",
          branch_code AS "branchCode",
          branch_name AS "branchName",
          phone_number AS "phoneNumber",
          default_initial_balance AS "defaultInitialBalance",
          opening_time AS "openingTime",
          closing_time AS "closingTime",
          address,
        is_central_hub AS "isCentralHub",
        is_active AS "isActive",
        created_at AS "createdAt",
        updated_at AS "updatedAt"`,
      values,
    );

    return requireRow(result.rows, 'Branch');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE branch
          SET deleted_at = CURRENT_TIMESTAMP, is_active = FALSE
        WHERE branch_code = $1 AND deleted_at IS NULL
        RETURNING 
          branch_id AS "branchId",
          branch_code AS "branchCode",
          branch_name AS "branchName",
          is_active AS "isActive",
          deleted_at AS "deletedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Branch');
  }
}