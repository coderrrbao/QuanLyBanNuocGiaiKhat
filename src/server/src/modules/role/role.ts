import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateRoleDto, UpdateRoleDto } from './role.dto.js';

const roleSelect = `
  SELECT role_id AS "roleId",
         role_code AS "roleCode",
         role_name AS "roleName",
         allowed_platform AS "allowedPlatform",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM role`;

@Injectable()
export class Role {
  role_id!: number;
  role_code!: string;
  role_name!: string;
  allowed_platform!: 'ADMIN' | 'POS';
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${roleSelect}
       WHERE deleted_at IS NULL
       ORDER BY role_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${roleSelect}
       WHERE role_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Role');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `${roleSelect}
       WHERE role_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Role');
  }

  async create(input: CreateRoleDto) {
    const result = await this.database.query(
      `INSERT INTO role (role_code, role_name, allowed_platform)
       VALUES ($1, $2, $3)
       RETURNING role_id AS "roleId",
                 role_code AS "roleCode",
                 role_name AS "roleName",
                 allowed_platform AS "allowedPlatform",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [input.code, input.name, input.allowedPlatform],
    );
    return requireRow(result.rows, 'Role');
  }

  async update(code: string, input: UpdateRoleDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.name !== undefined) {
      fields.push(`role_name = $${paramIndex++}`);
      values.push(input.name);
    }
    if (input.allowedPlatform !== undefined) {
      fields.push(`allowed_platform = $${paramIndex++}`);
      values.push(input.allowedPlatform);
    }

    if (fields.length === 0) {
      return this.getByCode(code);
    }

    values.push(code);
    const result = await this.database.query(
      `UPDATE role
          SET ${fields.join(', ')}
        WHERE role_code = $${paramIndex} AND deleted_at IS NULL
        RETURNING role_id AS "roleId",
                  role_code AS "roleCode",
                  role_name AS "roleName",
                  allowed_platform AS "allowedPlatform",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Role');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE role
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE role_code = $1 AND deleted_at IS NULL
        RETURNING role_id AS "roleId",
                  role_code AS "roleCode",
                  role_name AS "roleName",
                  deleted_at AS "deletedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Role');
  }
}
