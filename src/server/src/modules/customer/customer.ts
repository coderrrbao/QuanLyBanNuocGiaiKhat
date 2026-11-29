import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateCustomerDto, UpdateCustomerDto } from './customer.dto.js';

const customerSelect = `
  SELECT customer_id AS "customerId",
         customer_code AS "customerCode",
         phone_number AS "phoneNumber",
         full_name AS "fullName",
         gender,
         total_spent AS "totalSpent",
         tier_id AS "tierId",
         (SELECT tier_name FROM membership_tier WHERE tier_id = customer.tier_id) AS "tierName",
         (SELECT discount_percentage FROM membership_tier WHERE tier_id = customer.tier_id)
           AS "discountPercentage",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM customer`;

@Injectable()
export class Customer {
  customer_id!: number;
  customer_code!: string;
  phone_number!: string;
  full_name!: string | null;
  gender!: 'male' | 'female' | 'other' | null;
  total_spent!: number | string;
  tier_id!: number | null;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${customerSelect}
       WHERE deleted_at IS NULL
       ORDER BY customer_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${customerSelect}
       WHERE customer_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Customer');
  }

  async getByPhone(phone: string) {
    const result = await this.database.query(
      `${customerSelect}
       WHERE phone_number = $1 AND deleted_at IS NULL`,
      [phone],
    );
    return requireRow(result.rows, 'Customer');
  }

  async create(input: CreateCustomerDto) {
    const result = await this.database.query(
      `INSERT INTO customer (
         customer_code, phone_number, full_name, gender, tier_id
       ) VALUES ($1, $2, $3, $4, $5)
       RETURNING customer_id AS "customerId",
                 customer_code AS "customerCode",
                 phone_number AS "phoneNumber",
                 full_name AS "fullName",
                 gender,
                 total_spent AS "totalSpent",
                 tier_id AS "tierId",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.customerCode,
        input.phoneNumber,
        input.fullName ?? null,
        input.gender ?? null,
        input.tierId ?? null,
      ],
    );
    return requireRow(result.rows, 'Customer');
  }

  async updateByPhone(phone: string, input: UpdateCustomerDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.fullName !== undefined) {
      fields.push(`full_name = $${paramIndex++}`);
      values.push(input.fullName);
    }
    if (input.gender !== undefined) {
      fields.push(`gender = $${paramIndex++}`);
      values.push(input.gender);
    }
    if (input.tierId !== undefined) {
      fields.push(`tier_id = $${paramIndex++}`);
      values.push(input.tierId);
    }

    if (fields.length === 0) {
      return this.getByPhone(phone);
    }

    values.push(phone);
    const result = await this.database.query(
      `UPDATE customer
          SET ${fields.join(', ')}
        WHERE phone_number = $${paramIndex} AND deleted_at IS NULL
        RETURNING customer_id AS "customerId",
                  customer_code AS "customerCode",
                  phone_number AS "phoneNumber",
                  full_name AS "fullName",
                  gender,
                  total_spent AS "totalSpent",
                  tier_id AS "tierId",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Customer');
  }

  async deleteByPhone(phone: string) {
    const result = await this.database.query(
      `UPDATE customer
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE phone_number = $1 AND deleted_at IS NULL
        RETURNING customer_id AS "customerId",
                  customer_code AS "customerCode",
                  phone_number AS "phoneNumber",
                  deleted_at AS "deletedAt"`,
      [phone],
    );
    return requireRow(result.rows, 'Customer');
  }
}
