import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  CreatePromotionDto,
  PosVoucherQueryDto,
  PosVoucherValidationDto,
  UpdatePromotionDto,
} from './promotion.dto.js';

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
         start_date::text AS "startDate",
         end_date::text AS "endDate",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM promotion`;

type PosVoucherRecord = {
  promotionId: number;
  promotionCode: string;
  promotionName: string;
  promotionType: 'VOUCHER';
  voucherCode: string;
  categoryId: number | null;
  productId: number | null;
  branchId: number | null;
  discountPercentage: number;
  startDate: string;
  endDate: string;
};

@Injectable()
export class Promotion {
  promotion_id!: number;
  promotion_code!: string;
  promotion_name!: string;
  promotion_type!: 'AUTO' | 'VOUCHER';
  voucher_code!: string | null;
  category_id!: number | null;
  product_id!: number | null;
  branch_id!: number | null;
  discount_percentage!: number;
  start_date!: Date | string;
  end_date!: Date | string;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${promotionSelect}
       WHERE deleted_at IS NULL 
       ORDER BY promotion_id DESC`,
    );
    return result.rows;
  }

  findPosEligibleVouchers(input: PosVoucherQueryDto, branchId: number) {
    return this._findPosEligibleVouchers(
      input.customerId,
      branchId,
      input.items.map(item => item.productId),
    );
  }

  validatePosVoucher(input: PosVoucherValidationDto, branchId: number) {
    return this._validatePosVoucher(
      input.customerId,
      branchId,
      input.voucherCode,
      input.items.map(item => item.productId),
    );
  }

  private _findPosEligibleVouchers(customerId: number, branchId: number, productIds: number[]) {
    return this.findPosEligibleVouchersForProducts(customerId, branchId, productIds);
  }

  private _validatePosVoucher(
    customerId: number,
    branchId: number,
    voucherCode: string,
    productIds: number[],
  ) {
    return this.validatePosVoucherForProducts(customerId, branchId, voucherCode, productIds);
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

  private async findPosEligibleVouchersForProducts(
    customerId: number,
    branchId: number,
    productIds: number[],
  ) {
    await this.requirePosCustomer(customerId);
    const result = await this.database.query<PosVoucherRecord>(
      `${promotionSelect}
       WHERE promotion_type = 'VOUCHER'
         AND deleted_at IS NULL
         AND CURRENT_DATE BETWEEN start_date AND end_date
         AND (branch_id IS NULL OR branch_id = $1)
         AND EXISTS (
           SELECT 1
             FROM product eligible_product
            WHERE eligible_product.product_id = ANY($2::int[])
              AND eligible_product.deleted_at IS NULL
              AND eligible_product.processing_status = 'active'
              AND (promotion.product_id IS NULL OR promotion.product_id = eligible_product.product_id)
              AND (promotion.category_id IS NULL OR promotion.category_id = eligible_product.category_id)
         )
       ORDER BY CASE WHEN branch_id = $1 THEN 0 ELSE 1 END,
                end_date ASC,
                promotion_id DESC`,
      [branchId, productIds],
    );
    return result.rows;
  }

  private async validatePosVoucherForProducts(
    customerId: number,
    branchId: number,
    voucherCode: string,
    productIds: number[],
  ) {
    await this.requirePosCustomer(customerId);
    const result = await this.database.query<PosVoucherRecord & { currentDate: string }>(
      `SELECT promotion_id AS "promotionId",
              promotion_code AS "promotionCode",
              promotion_name AS "promotionName",
              promotion_type AS "promotionType",
              voucher_code AS "voucherCode",
              category_id AS "categoryId",
              product_id AS "productId",
              branch_id AS "branchId",
              discount_percentage AS "discountPercentage",
              start_date::text AS "startDate",
              end_date::text AS "endDate",
              CURRENT_DATE::text AS "currentDate"
         FROM promotion
        WHERE UPPER(voucher_code) = UPPER($1)
          AND promotion_type = 'VOUCHER'
          AND deleted_at IS NULL
        LIMIT 1`,
      [voucherCode],
    );
    const voucher = result.rows[0];
    if (!voucher) {
      throw new BadRequestException('Mã voucher không tồn tại hoặc đã bị ngừng.');
    }
    if (voucher.currentDate < voucher.startDate) {
      throw new BadRequestException(`Voucher chỉ có hiệu lực từ ${voucher.startDate}.`);
    }
    if (voucher.currentDate > voucher.endDate) {
      throw new BadRequestException(`Voucher đã hết hạn vào ${voucher.endDate}.`);
    }
    if (voucher.branchId !== null && voucher.branchId !== branchId) {
      throw new BadRequestException('Voucher không áp dụng tại chi nhánh này.');
    }

    const eligibleProduct = await this.database.query<{ eligible: boolean }>(
      `SELECT EXISTS (
         SELECT 1
           FROM product
          WHERE product_id = ANY($1::int[])
            AND deleted_at IS NULL
            AND processing_status = 'active'
            AND ($2::int IS NULL OR product_id = $2)
            AND ($3::int IS NULL OR category_id = $3)
       ) AS eligible`,
      [productIds, voucher.productId, voucher.categoryId],
    );
    if (!eligibleProduct.rows[0]?.eligible) {
      throw new BadRequestException('Voucher không áp dụng cho sản phẩm trong giỏ hàng.');
    }

    const { currentDate: _currentDate, ...validVoucher } = voucher;
    return validVoucher;
  }

  private async requirePosCustomer(customerId: number) {
    const result = await this.database.query(
      `SELECT customer_id
         FROM customer
        WHERE customer_id = $1 AND deleted_at IS NULL`,
      [customerId],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException('Khách hàng không tồn tại hoặc đã bị xóa.');
    }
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
                 start_date::text AS "startDate",
                 end_date::text AS "endDate",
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
                  start_date::text AS "startDate",
                  end_date::text AS "endDate",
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