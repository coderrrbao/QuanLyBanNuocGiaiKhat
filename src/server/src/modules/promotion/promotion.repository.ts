import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreatePromotionDto, UpdatePromotionDto } from './promotion.dto.js';

const promotionSelect = `
  SELECT promotion_id AS "promotionId",
         promotion_code AS "promotionCode",
         promotion_name AS "promotionName",
         promotion_type AS "promotionType",
         voucher_code AS "voucherCode",
         category_id AS "categoryId",
         product_id AS "productId",
         branch_id AS "branchId",
         discount_percentage AS "discountPercentage",
         start_date AS "startDate",
         end_date AS "endDate",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM promotion`;

@Injectable()
export class PromotionRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  findAll() {
    return this.database.query(
      `${promotionSelect}
       WHERE deleted_at IS NULL 
       ORDER BY promotion_id DESC`,
    );
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${promotionSelect}
       WHERE promotion_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Promotion');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `${promotionSelect}
       WHERE promotion_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Promotion');
  }

  async getValidVoucher(voucherCode: string, branchId?: number) {
    const result = await this.database.query(
      `${promotionSelect}
       WHERE UPPER(voucher_code) = UPPER($1) 
         AND promotion_type = 'VOUCHER' 
         AND deleted_at IS NULL 
         AND CURRENT_DATE BETWEEN start_date AND end_date
         AND ($2::int IS NULL OR branch_id IS NULL OR branch_id = $2)
       ORDER BY CASE WHEN branch_id = $2 THEN 0 ELSE 1 END, promotion_id DESC
       LIMIT 1`,
      [voucherCode, branchId ?? null],
    );
    return requireRow(result.rows, 'Voucher');
  }

  async create(input: CreatePromotionDto) {
    const result = await this.database.query(
      `INSERT INTO promotion (
         promotion_code, promotion_name, promotion_type, voucher_code,
         category_id, product_id, branch_id, discount_percentage,
         start_date, end_date
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING promotion_id AS "promotionId",
                 promotion_code AS "promotionCode",
                 promotion_name AS "promotionName",
                 promotion_type AS "promotionType",
                 voucher_code AS "voucherCode",
                 category_id AS "categoryId",
                 product_id AS "productId",
                 branch_id AS "branchId",
                 discount_percentage AS "discountPercentage",
                 start_date AS "startDate",
                 end_date AS "endDate",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.promotionCode,
        input.promotionName,
        input.promotionType,
        input.voucherCode ?? null,
        input.categoryId ?? null,
        input.productId ?? null,
        input.branchId ?? null,
        input.discountPercentage,
        input.startDate,
        input.endDate,
      ],
    );
    return requireRow(result.rows, 'Promotion');
  }

  async update(code: string, input: UpdatePromotionDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.promotionName !== undefined) {
      fields.push(`promotion_name = $${paramIndex++}`);
      values.push(input.promotionName);
    }
    if (input.promotionType !== undefined) {
      fields.push(`promotion_type = $${paramIndex++}`);
      values.push(input.promotionType);
    }
    if (input.voucherCode !== undefined) {
      fields.push(`voucher_code = $${paramIndex++}`);
      values.push(input.voucherCode);
    }
    if (input.categoryId !== undefined) {
      fields.push(`category_id = $${paramIndex++}`);
      values.push(input.categoryId);
    }
    if (input.productId !== undefined) {
      fields.push(`product_id = $${paramIndex++}`);
      values.push(input.productId);
    }
    if (input.branchId !== undefined) {
      fields.push(`branch_id = $${paramIndex++}`);
      values.push(input.branchId);
    }
    if (input.discountPercentage !== undefined) {
      fields.push(`discount_percentage = $${paramIndex++}`);
      values.push(input.discountPercentage);
    }
    if (input.startDate !== undefined) {
      fields.push(`start_date = $${paramIndex++}`);
      values.push(input.startDate);
    }
    if (input.endDate !== undefined) {
      fields.push(`end_date = $${paramIndex++}`);
      values.push(input.endDate);
    }

    if (fields.length === 0) {
      return this.getByCode(code);
    }

    values.push(code);
    const result = await this.database.query(
      `UPDATE promotion 
          SET ${fields.join(', ')}
        WHERE promotion_code = $${paramIndex} AND deleted_at IS NULL
        RETURNING promotion_id AS "promotionId",
                  promotion_code AS "promotionCode",
                  promotion_name AS "promotionName",
                  promotion_type AS "promotionType",
                  voucher_code AS "voucherCode",
                  category_id AS "categoryId",
                  product_id AS "productId",
                  branch_id AS "branchId",
                  discount_percentage AS "discountPercentage",
                  start_date AS "startDate",
                  end_date AS "endDate",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Promotion');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE promotion
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE promotion_code = $1 AND deleted_at IS NULL
        RETURNING promotion_id AS "promotionId",
                  promotion_code AS "promotionCode",
                  promotion_name AS "promotionName",
                  deleted_at AS "deletedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Promotion');
  }
}