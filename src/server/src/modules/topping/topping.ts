import { BadRequestException, ConflictException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { CreateToppingDto, UpdateToppingDto } from './topping.dto.js';

const toppingSelect = `
  SELECT topping_id AS "toppingId",
         topping_code AS "toppingCode",
         topping_name AS "toppingName",
         price,
         image_url AS "imageUrl",
         item_type AS "itemType",
         semi_product_id AS "semiProductId",
         ingredient_id AS "ingredientId",
         standard_quantity AS "standardQuantity",
         is_active AS "isActive",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM topping`;

@Injectable()
export class Topping {
  topping_id!: number;
  topping_code!: string;
  topping_name!: string;
  price!: number | string;
  image_url!: string | null;
  item_type!: 'semiProduct' | 'INGREDIENT';
  semi_product_id!: number | null;
  ingredient_id!: number | null;
  standard_quantity!: number | string;
  is_active!: boolean;

  
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${toppingSelect}
       WHERE deleted_at IS NULL
       ORDER BY topping_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${toppingSelect}
       WHERE topping_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Topping');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `${toppingSelect}
       WHERE topping_code = $1 AND deleted_at IS NULL`,
      [code],
    );
    return requireRow(result.rows, 'Topping');
  }

  async create(input: CreateToppingDto) {
    try {
      const result = await this.database.query(
        `INSERT INTO topping (
         topping_code, topping_name, price, image_url, item_type, semi_product_id,
         ingredient_id, standard_quantity, is_active
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING topping_id AS "toppingId",
                 topping_code AS "toppingCode",
                 topping_name AS "toppingName",
                 price,
                 image_url AS "imageUrl",
                 item_type AS "itemType",
                 semi_product_id AS "semiProductId",
                 ingredient_id AS "ingredientId",
                 standard_quantity AS "standardQuantity",
                 is_active AS "isActive",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.toppingCode,
        input.name,
        input.price,
        input.imageUrl ?? null,
        input.itemType,
        input.semiProductId ?? null,
        input.ingredientId ?? null,
        input.standardQuantity,
        input.isActive,
      ],
      );
      return requireRow(result.rows, 'Topping');
    } catch (error) {
      if (
        typeof error === 'object'
        && error !== null
        && 'code' in error
        && error.code === '23505'
        && 'constraint' in error
        && error.constraint === 'topping_topping_code_key'
      ) {
        throw new ConflictException('Mã topping đã tồn tại. Vui lòng nhập mã khác.');
      }
      throw error;
    }
  }

  async update(code: string, input: UpdateToppingDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.name !== undefined) {
      fields.push(`topping_name = $${paramIndex++}`);
      values.push(input.name);
    }
    if (input.price !== undefined) {
      fields.push(`price = $${paramIndex++}`);
      values.push(input.price);
    }
    if (input.imageUrl !== undefined) {
      fields.push(`image_url = $${paramIndex++}`);
      values.push(input.imageUrl);
    }
    if (input.standardQuantity !== undefined) {
      fields.push(`standard_quantity = $${paramIndex++}`);
      values.push(input.standardQuantity);
    }
    if (input.isActive !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      values.push(input.isActive);
    }

    const hasSourceChange = input.itemType !== undefined
      || input.semiProductId !== undefined
      || input.ingredientId !== undefined;
    if (hasSourceChange) {
      const current = await this.getByCode(code);
      const itemType = input.itemType ?? current.itemType;
      const semiProductId = input.semiProductId !== undefined
        ? input.semiProductId
        : current.semiProductId;
      const ingredientId = input.ingredientId !== undefined
        ? input.ingredientId
        : current.ingredientId;
      const validSource = itemType === 'semiProduct'
        ? semiProductId !== null && semiProductId !== undefined
          && (ingredientId === null || ingredientId === undefined)
        : itemType === 'INGREDIENT'
          ? ingredientId !== null && ingredientId !== undefined
            && (semiProductId === null || semiProductId === undefined)
          : false;

      if (!validSource) {
        throw new BadRequestException(
          'Topping source must match the selected item type.',
        );
      }

      fields.push(`item_type = $${paramIndex++}`);
      values.push(itemType);
      fields.push(`semi_product_id = $${paramIndex++}`);
      values.push(semiProductId);
      fields.push(`ingredient_id = $${paramIndex++}`);
      values.push(ingredientId);
    }

    if (fields.length === 0) {
      return this.getByCode(code);
    }

    values.push(code);
    const result = await this.database.query(
      `UPDATE topping
          SET ${fields.join(', ')}
        WHERE topping_code = $${paramIndex} AND deleted_at IS NULL
        RETURNING topping_id AS "toppingId",
                  topping_code AS "toppingCode",
                  topping_name AS "toppingName",
                  price,
                  image_url AS "imageUrl",
                  item_type AS "itemType",
                  semi_product_id AS "semiProductId",
                  ingredient_id AS "ingredientId",
                  standard_quantity AS "standardQuantity",
                  is_active AS "isActive",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Topping');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `UPDATE topping
          SET deleted_at = CURRENT_TIMESTAMP, is_active = FALSE
        WHERE topping_code = $1 AND deleted_at IS NULL
        RETURNING topping_id AS "toppingId",
                  topping_code AS "toppingCode",
                  topping_name AS "toppingName",
                  is_active AS "isActive",
                  deleted_at AS "deletedAt"`,
      [code],
    );
    return requireRow(result.rows, 'Topping');
  }
}
