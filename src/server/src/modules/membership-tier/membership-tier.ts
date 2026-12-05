import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateMembershipTierDto, UpdateMembershipTierDto } from './membership-tier.dto.js';

const membershipTierSelect = `
  SELECT tier_id AS "tierId",
         tier_code AS "tierCode",
         tier_name AS "tierName",
         discount_percentage AS "discountPercentage",
         min_spending_required AS "minSpendingRequired",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM membership_tier`;

function isTierCodeUniqueViolation(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && 'code' in error
    && error.code === '23505'
    && 'constraint' in error
    && error.constraint === 'membership_tier_tier_code_key';
}

@Injectable()
export class MembershipTier {
  tier_id!: number;
  tier_code!: string;
  tier_name!: string;
  discount_percentage!: number;
  min_spending_required!: number | string;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${membershipTierSelect}
       WHERE deleted_at IS NULL
       ORDER BY tier_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${membershipTierSelect}
       WHERE tier_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Membership tier');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `${membershipTierSelect}
       WHERE tier_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Membership tier');
  }

  async create(input: CreateMembershipTierDto) {
    try {
      const result = await this.database.query(
        `INSERT INTO membership_tier (
           tier_code, tier_name, discount_percentage, min_spending_required
         ) VALUES ($1, $2, $3, $4)
         RETURNING tier_id AS "tierId",
                   tier_code AS "tierCode",
                   tier_name AS "tierName",
                   discount_percentage AS "discountPercentage",
                   min_spending_required AS "minSpendingRequired",
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"`,
        [
          input.tierCode,
          input.name,
          input.discountPercentage,
          input.minSpendingRequired,
        ],
      );
      return requireRow(result.rows, 'Membership tier');
    } catch (error) {
      if (isTierCodeUniqueViolation(error)) {
        throw new ConflictException('Mã hạng thành viên đã tồn tại. Vui lòng nhập mã khác.');
      }
      throw error;
    }
  }

  async update(code: string, input: UpdateMembershipTierDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.name !== undefined) {
      fields.push(`tier_name = $${paramIndex++}`);
      values.push(input.name);
    }
    if (input.discountPercentage !== undefined) {
      fields.push(`discount_percentage = $${paramIndex++}`);
      values.push(input.discountPercentage);
    }
    if (input.minSpendingRequired !== undefined) {
      fields.push(`min_spending_required = $${paramIndex++}`);
      values.push(input.minSpendingRequired);
    }

    if (fields.length === 0) {
      return this.getByCode(code);
    }

    values.push(code);
    const result = await this.database.query(
      `UPDATE membership_tier
          SET ${fields.join(', ')}
        WHERE tier_code = $${paramIndex} AND deleted_at IS NULL
        RETURNING tier_id AS "tierId",
                  tier_code AS "tierCode",
                  tier_name AS "tierName",
                  discount_percentage AS "discountPercentage",
                  min_spending_required AS "minSpendingRequired",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Membership tier');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE membership_tier
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE tier_code = $1 AND deleted_at IS NULL
        RETURNING tier_id AS "tierId",
                  tier_code AS "tierCode",
                  tier_name AS "tierName",
                  deleted_at AS "deletedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Membership tier');
  }
}
