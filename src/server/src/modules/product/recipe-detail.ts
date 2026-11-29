import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  type CreateRecipeDetailRequest,
  type UpdateRecipeDetailRequest,
} from './product.validator.js';

const recipeDetailSelect = `
  SELECT recipe_detail.recipe_detail_id AS "recipeDetailId",
         recipe_detail.recipe_id AS "recipeId",
         recipe_detail.component_type AS "componentType",
         recipe_detail.ingredient_id AS "ingredientId",
         recipe_detail.component_semi_product_id AS "componentSemiProductId",
         COALESCE(ingredient.ingredient_name, semi_product.semi_product_name) AS "componentName",
         COALESCE(ingredient.unit, semi_product.output_unit) AS "componentUnit",
         recipe_detail.quantity,
         recipe_detail.loss_percentage AS "lossPercentage",
         recipe_detail.is_optional AS "isOptional",
         recipe_detail.created_at AS "createdAt",
         recipe_detail.updated_at AS "updatedAt"
    FROM recipe_detail
    LEFT JOIN ingredient ON ingredient.ingredient_id = recipe_detail.ingredient_id
    LEFT JOIN semi_product
      ON semi_product.semi_product_id = recipe_detail.component_semi_product_id`;

@Injectable()
export class RecipeDetail {
  recipe_detail_id!: number;
  recipe_id!: number;
  component_type!: 'INGREDIENT' | 'semiProduct';
  ingredient_id!: number | null;
  component_semi_product_id!: number | null;
  quantity!: number | string;
  loss_percentage!: number | string;
  is_optional!: boolean;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

async findRecipeDetails() {
    const result = await this.database.query(
      `${recipeDetailSelect}
       ORDER BY recipe_detail_id`,
    );
    return result.rows;
  }

async getRecipeDetailById(id: number) {
    const result = await this.database.query(
      `${recipeDetailSelect}
       WHERE recipe_detail_id = $1`,
      [id],
    );
    return requireRow(result.rows, 'Recipe detail');
  }

async createRecipeDetail(input: CreateRecipeDetailRequest) {
    const isIngredient = input.componentType === 'INGREDIENT'
      && input.ingredientId != null
      && input.componentSemiProductId == null;
    const isSemiProduct = input.componentType === 'semiProduct'
      && input.componentSemiProductId != null
      && input.ingredientId == null;
    if (!isIngredient && !isSemiProduct) {
      throw new BadRequestException(
        'Recipe component type must match exactly one ingredient or semi-product.',
      );
    }

    const result = await this.database.query(
      `INSERT INTO recipe_detail (
         recipe_id, component_type, ingredient_id, component_semi_product_id,
         quantity, loss_percentage, is_optional
       ) VALUES ($1, $2, $3, $4, $5, COALESCE($6, 0), COALESCE($7, FALSE))
       RETURNING recipe_detail_id AS "recipeDetailId",
                 recipe_id AS "recipeId",
                 component_type AS "componentType",
                 ingredient_id AS "ingredientId",
                 component_semi_product_id AS "componentSemiProductId",
                 quantity,
                 loss_percentage AS "lossPercentage",
                 is_optional AS "isOptional",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.recipeId,
        input.componentType,
        input.ingredientId ?? null,
        input.componentSemiProductId ?? null,
        input.quantity,
        input.lossPercentage ?? null,
        input.isOptional ?? null,
      ],
    );
    return requireRow(result.rows, 'Recipe detail');
  }

async updateRecipeDetail(id: number, input: UpdateRecipeDetailRequest) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    const add = (column: string, value: unknown) => {
      fields.push(`${column} = $${index++}`);
      values.push(value);
    };

    if (input.recipeId !== undefined) add('recipe_id', input.recipeId);
    if (input.componentType !== undefined) add('component_type', input.componentType);
    if (input.ingredientId !== undefined) add('ingredient_id', input.ingredientId);
    if (input.componentSemiProductId !== undefined) {
      add('component_semi_product_id', input.componentSemiProductId);
    }
    if (input.quantity !== undefined) add('quantity', input.quantity);
    if (input.lossPercentage !== undefined) add('loss_percentage', input.lossPercentage);
    if (input.isOptional !== undefined) add('is_optional', input.isOptional);
    if (fields.length === 0) return this.getRecipeDetailById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE recipe_detail
          SET ${fields.join(', ')}
        WHERE recipe_detail_id = $${index}
        RETURNING recipe_detail_id AS "recipeDetailId",
                  recipe_id AS "recipeId",
                  component_type AS "componentType",
                  ingredient_id AS "ingredientId",
                  component_semi_product_id AS "componentSemiProductId",
                  quantity,
                  loss_percentage AS "lossPercentage",
                  is_optional AS "isOptional",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Recipe detail');
  }

async deleteRecipeDetail(id: number) {
    const result = await this.database.query(
      `DELETE FROM recipe_detail
        WHERE recipe_detail_id = $1
        RETURNING recipe_detail_id AS "recipeDetailId",
                  recipe_id AS "recipeId",
                  component_type AS "componentType",
                  ingredient_id AS "ingredientId",
                  component_semi_product_id AS "componentSemiProductId",
                  quantity,
                  loss_percentage AS "lossPercentage",
                  is_optional AS "isOptional"`,
      [id],
    );
    return requireRow(result.rows, 'Recipe detail');
  }

}
