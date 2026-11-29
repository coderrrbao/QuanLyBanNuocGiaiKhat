import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  type CreateProductSizeRequest,
  type UpdateProductSizeRequest,
} from './product.validator.js';

const productSizeSelect = `
  SELECT size_id AS "sizeId",
         product_id AS "productId",
         size_name AS "sizeName",
         size_code AS "sizeCode",
         extra_price AS "extraPrice",
         ingredient_percentage AS "ingredientPercentage",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM product_size`;

@Injectable()
export class ProductSize {
  size_id!: number;
  product_id!: number;
  size_name!: string;
  size_code!: string;
  extra_price!: number | string;
  ingredient_percentage!: number;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

async findProductSizes() {
    const result = await this.database.query(
      `${productSizeSelect}
       WHERE deleted_at IS NULL
       ORDER BY size_id`,
    );
    return result.rows;
  }

async getProductSizeById(id: number) {
    const result = await this.database.query(
      `${productSizeSelect}
       WHERE size_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Product size');
  }

async createProductSize(input: CreateProductSizeRequest) {
    const result = await this.database.query(
      `INSERT INTO product_size (
         product_id, size_name, size_code, extra_price, ingredient_percentage
       ) VALUES ($1, $2, $3, COALESCE($4, 0), COALESCE($5, 100))
       RETURNING size_id AS "sizeId",
                 product_id AS "productId",
                 size_name AS "sizeName",
                 size_code AS "sizeCode",
                 extra_price AS "extraPrice",
                 ingredient_percentage AS "ingredientPercentage",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.productId,
        input.sizeName,
        input.sizeCode,
        input.extraPrice ?? null,
        input.ingredientPercentage ?? null,
      ],
    );
    return requireRow(result.rows, 'Product size');
  }

async updateProductSize(id: number, input: UpdateProductSizeRequest) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    const add = (column: string, value: unknown) => {
      fields.push(`${column} = $${index++}`);
      values.push(value);
    };

    if (input.productId !== undefined) add('product_id', input.productId);
    if (input.sizeName !== undefined) add('size_name', input.sizeName);
    if (input.sizeCode !== undefined) add('size_code', input.sizeCode);
    if (input.extraPrice !== undefined) add('extra_price', input.extraPrice);
    if (input.ingredientPercentage !== undefined) {
      add('ingredient_percentage', input.ingredientPercentage);
    }
    if (fields.length === 0) return this.getProductSizeById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE product_size
          SET ${fields.join(', ')}
        WHERE size_id = $${index} AND deleted_at IS NULL
        RETURNING size_id AS "sizeId",
                  product_id AS "productId",
                  size_name AS "sizeName",
                  size_code AS "sizeCode",
                  extra_price AS "extraPrice",
                  ingredient_percentage AS "ingredientPercentage",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Product size');
  }

async deleteProductSize(id: number) {
    const result = await this.database.query(
      `UPDATE product_size
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE size_id = $1 AND deleted_at IS NULL
        RETURNING size_id AS "sizeId",
                  product_id AS "productId",
                  size_name AS "sizeName",
                  size_code AS "sizeCode",
                  extra_price AS "extraPrice",
                  ingredient_percentage AS "ingredientPercentage",
                  deleted_at AS "deletedAt"`,
      [id],
    );
    return requireRow(result.rows, 'Product size');
  }

}
