import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type {
  CreateBranchProductPriceDto,
  UpdateBranchProductPriceDto,
} from './branch-product-price.dto.js';

const branchProductPriceSelect = `
  SELECT branch_price_id AS "branchPriceId",
         branch_id AS "branchId",
         product_id AS "productId",
         custom_price AS "customPrice",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM branch_product_price`;

@Injectable()
export class BranchProductPrice {
  branch_price_id!: number;
  branch_id!: number;
  product_id!: number;
  custom_price!: number | string;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${branchProductPriceSelect}
       ORDER BY branch_price_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${branchProductPriceSelect}
       WHERE branch_price_id = $1`,
      [id],
    );
    return requireRow(result.rows, 'Branch product price');
  }

  async create(input: CreateBranchProductPriceDto) {
    const result = await this.database.query(
      `INSERT INTO branch_product_price (branch_id, product_id, custom_price)
       VALUES ($1, $2, $3)
       ON CONFLICT (branch_id, product_id)
       DO UPDATE SET custom_price = EXCLUDED.custom_price
       RETURNING branch_price_id AS "branchPriceId",
                 branch_id AS "branchId",
                 product_id AS "productId",
                 custom_price AS "customPrice",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [input.branchId, input.productId, input.customPrice],
    );
    return requireRow(result.rows, 'Branch product price');
  }

  async update(id: number, input: UpdateBranchProductPriceDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    const add = (column: string, value: unknown) => {
      fields.push(`${column} = $${index++}`);
      values.push(value);
    };

    if (input.branchId !== undefined) add('branch_id', input.branchId);
    if (input.productId !== undefined) add('product_id', input.productId);
    if (input.customPrice !== undefined) add('custom_price', input.customPrice);
    if (fields.length === 0) return this.getById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE branch_product_price
          SET ${fields.join(', ')}
        WHERE branch_price_id = $${index}
        RETURNING branch_price_id AS "branchPriceId",
                  branch_id AS "branchId",
                  product_id AS "productId",
                  custom_price AS "customPrice",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Branch product price');
  }

  async delete(id: number) {
    const result = await this.database.query(
      `DELETE FROM branch_product_price
        WHERE branch_price_id = $1
        RETURNING branch_price_id AS "branchPriceId",
                  branch_id AS "branchId",
                  product_id AS "productId",
                  custom_price AS "customPrice"`,
      [id],
    );
    return requireRow(result.rows, 'Branch product price');
  }
}
