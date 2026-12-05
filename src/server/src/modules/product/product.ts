import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  type CreateProductRequest,
  type UpdateProductRequest,
} from './product.validator.js';

const productSelect = `
  SELECT product_id AS "productId",
         product_code AS "productCode",
         product_name AS "productName",
         category_id AS "categoryId",
         (SELECT category_name
            FROM category
           WHERE category.category_id = product.category_id) AS "categoryName",
         price,
         product_type AS "productType",
         image_url AS "imageUrl",
         volume,
         unit,
         processing_status AS "processingStatus",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM product`;

@Injectable()
export class Product {
  product_id!: number;
  product_code!: string;
  product_name!: string;
  category_id!: number | null;
  price!: number | string;
  product_type!: 'packaged' | 'processed';
  image_url!: string | null;
  volume!: number | null;
  unit!: string;
  processing_status!: 'active' | 'hidden';

  
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${productSelect}
       WHERE deleted_at IS NULL
       ORDER BY product_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${productSelect}
       WHERE product_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Product');
  }

  async findOne(code: string) {
    const result = await this.database.query(
      `${productSelect}
       WHERE product_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Product');
  }

  async create(input: CreateProductRequest) {
    const result = await this.database.query(
      `INSERT INTO product (
         product_code, product_name, category_id, price,
         product_type, image_url, volume, unit, processing_status
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING product_id AS "productId",
                 product_code AS "productCode",
                 product_name AS "productName",
                 category_id AS "categoryId",
                 price,
                 product_type AS "productType",
                 image_url AS "imageUrl",
                 volume,
                 unit,
                 processing_status AS "processingStatus",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.productCode,
        input.name,
        input.categoryId ?? null,
        input.price,
        input.type,
        input.imageUrl ?? null,
        input.volume ?? null,
        input.unit ?? 'ly',
        input.processingStatus ?? 'active',
      ],
    );
    return requireRow(result.rows, 'Product');
  }

  async update(code: string, input: UpdateProductRequest) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.name !== undefined) {
      fields.push(`product_name = $${paramIndex++}`);
      values.push(input.name);
    }
    if (input.categoryId !== undefined) {
      fields.push(`category_id = $${paramIndex++}`);
      values.push(input.categoryId);
    }
    if (input.price !== undefined) {
      fields.push(`price = $${paramIndex++}`);
      values.push(input.price);
    }
    if (input.type !== undefined) {
      fields.push(`product_type = $${paramIndex++}`);
      values.push(input.type);
    }
    if (input.imageUrl !== undefined) {
      fields.push(`image_url = $${paramIndex++}`);
      values.push(input.imageUrl);
    }
    if (input.volume !== undefined) {
      fields.push(`volume = $${paramIndex++}`);
      values.push(input.volume);
    }
    if (input.unit !== undefined) {
      fields.push(`unit = $${paramIndex++}`);
      values.push(input.unit);
    }
    if (input.processingStatus !== undefined) {
      fields.push(`processing_status = $${paramIndex++}`);
      values.push(input.processingStatus);
    }

    if (fields.length === 0) {
      return this.findOne(code);
    }

    values.push(code);
    const result = await this.database.query(
      `UPDATE product
          SET ${fields.join(', ')}
        WHERE product_code = $${paramIndex} AND deleted_at IS NULL
        RETURNING product_id AS "productId",
                  product_code AS "productCode",
                  product_name AS "productName",
                  category_id AS "categoryId",
                  price,
                  product_type AS "productType",
                  image_url AS "imageUrl",
                  volume,
                  unit,
                  processing_status AS "processingStatus",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Product');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE product
          SET deleted_at = CURRENT_TIMESTAMP, processing_status = 'hidden'
        WHERE product_code = $1 AND deleted_at IS NULL
        RETURNING product_id AS "productId",
                  product_code AS "productCode",
                  product_name AS "productName",
                  category_id AS "categoryId",
                  price,
                  product_type AS "productType",
                  image_url AS "imageUrl",
                  volume,
                  unit,
                  processing_status AS "processingStatus",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Product');
  }
}
