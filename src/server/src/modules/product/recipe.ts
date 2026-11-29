import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  type CreateRecipeRequest,
  type UpdateRecipeRequest,
} from './product.validator.js';

const recipeSelect = `
  SELECT recipe_id AS "recipeId",
         recipe_code AS "recipeCode",
         target_type AS "targetType",
         product_id AS "productId",
         semi_product_id AS "semiProductId",
         note,
         is_active AS "isActive",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM recipe`;

@Injectable()
export class Recipe {
  recipe_id!: number;
  recipe_code!: string;
  target_type!: 'PRODUCT' | 'semiProduct';
  product_id!: number | null;
  semi_product_id!: number | null;
  note!: string | null;
  is_active!: boolean;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

async findRecipes() {
    const result = await this.database.query(
      `${recipeSelect}
       WHERE deleted_at IS NULL
       ORDER BY recipe_id`,
    );
    return result.rows;
  }

async getRecipeById(id: number) {
    const result = await this.database.query(
      `${recipeSelect}
       WHERE recipe_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Recipe');
  }

async createRecipe(input: CreateRecipeRequest) {
    const isProductTarget = input.targetType === 'PRODUCT'
      && input.productId != null
      && input.semiProductId == null;
    const isSemiProductTarget = input.targetType === 'semiProduct'
      && input.semiProductId != null
      && input.productId == null;
    if (!isProductTarget && !isSemiProductTarget) {
      throw new BadRequestException(
        'Recipe target type must match exactly one product or semi-product.',
      );
    }

    const targetColumn = isProductTarget ? 'product_id' : 'semi_product_id';
    const targetId = isProductTarget ? input.productId : input.semiProductId;
    const restored = await this.database.query(
      `UPDATE recipe
          SET recipe_code = $1,
              target_type = $2,
              product_id = $3,
              semi_product_id = $4,
              note = $5,
              is_active = COALESCE($6, TRUE),
              deleted_at = NULL
        WHERE ${targetColumn} = $7 AND deleted_at IS NOT NULL
        RETURNING recipe_id AS "recipeId",
                  recipe_code AS "recipeCode",
                  target_type AS "targetType",
                  product_id AS "productId",
                  semi_product_id AS "semiProductId",
                  note,
                  is_active AS "isActive",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      [
        input.recipeCode,
        input.targetType,
        input.productId ?? null,
        input.semiProductId ?? null,
        input.note ?? null,
        input.isActive ?? null,
        targetId,
      ],
    );
    if (restored.rows[0]) return restored.rows[0];

    const result = await this.database.query(
      `INSERT INTO recipe (
         recipe_code, target_type, product_id, semi_product_id, note, is_active
       ) VALUES ($1, $2, $3, $4, $5, COALESCE($6, TRUE))
       RETURNING recipe_id AS "recipeId",
                 recipe_code AS "recipeCode",
                 target_type AS "targetType",
                 product_id AS "productId",
                 semi_product_id AS "semiProductId",
                 note,
                 is_active AS "isActive",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.recipeCode,
        input.targetType,
        input.productId ?? null,
        input.semiProductId ?? null,
        input.note ?? null,
        input.isActive ?? null,
      ],
    );
    return requireRow(result.rows, 'Recipe');
  }

async updateRecipe(id: number, input: UpdateRecipeRequest) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    const add = (column: string, value: unknown) => {
      fields.push(`${column} = $${index++}`);
      values.push(value);
    };

    if (input.recipeCode !== undefined) add('recipe_code', input.recipeCode);
    if (input.targetType !== undefined) add('target_type', input.targetType);
    if (input.productId !== undefined) add('product_id', input.productId);
    if (input.semiProductId !== undefined) add('semi_product_id', input.semiProductId);
    if (input.note !== undefined) add('note', input.note);
    if (input.isActive !== undefined) add('is_active', input.isActive);
    if (fields.length === 0) return this.getRecipeById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE recipe
          SET ${fields.join(', ')}
        WHERE recipe_id = $${index} AND deleted_at IS NULL
        RETURNING recipe_id AS "recipeId",
                  recipe_code AS "recipeCode",
                  target_type AS "targetType",
                  product_id AS "productId",
                  semi_product_id AS "semiProductId",
                  note,
                  is_active AS "isActive",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Recipe');
  }

async deleteRecipe(id: number) {
    const result = await this.database.query(
      `UPDATE recipe
          SET deleted_at = CURRENT_TIMESTAMP, is_active = FALSE
        WHERE recipe_id = $1 AND deleted_at IS NULL
        RETURNING recipe_id AS "recipeId",
                  recipe_code AS "recipeCode",
                  target_type AS "targetType",
                  product_id AS "productId",
                  semi_product_id AS "semiProductId",
                  note,
                  is_active AS "isActive",
                  deleted_at AS "deletedAt"`,
      [id],
    );
    return requireRow(result.rows, 'Recipe');
  }

}
