import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type {
  CreateAllowedToppingDto,
  CreateProductSizeDto,
  CreateRecipeDetailDto,
  CreateRecipeDto,
  CreateSemiProductDto,
  UpdateProductSizeDto,
  UpdateRecipeDetailDto,
  UpdateRecipeDto,
  UpdateSemiProductDto,
} from './product-resources.dto.js';

type SemiProductPatch = UpdateSemiProductDto;
type RecipePatch = UpdateRecipeDto;
type RecipeDetailPatch = UpdateRecipeDetailDto;
type ProductSizePatch = UpdateProductSizeDto;

const semiProductSelect = `
  SELECT semi_product_id AS "semiProductId",
         semi_product_code AS "semiProductCode",
         semi_product_name AS "semiProductName",
         output_unit AS "outputUnit",
         batch_standard_output AS "batchStandardOutput",
         shelf_life_hours AS "shelfLifeHours",
         prep_time_minutes AS "prepTimeMinutes",
         storage_guide AS "storageGuide",
         standard_cost_per_unit AS "standardCostPerUnit",
         is_active AS "isActive",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM semi_product`;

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
export class ProductResourcesRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findSemiProducts() {
    const result = await this.database.query(
      `${semiProductSelect}
       WHERE deleted_at IS NULL
       ORDER BY semi_product_id`,
    );
    return result.rows;
  }

  async getSemiProductById(id: number) {
    const result = await this.database.query(
      `${semiProductSelect}
       WHERE semi_product_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Semi-product');
  }

  async createSemiProduct(input: CreateSemiProductDto) {
    const result = await this.database.query(
      `INSERT INTO semi_product (
         semi_product_code, semi_product_name, output_unit,
         batch_standard_output, shelf_life_hours, prep_time_minutes,
         storage_guide, standard_cost_per_unit, is_active
       ) VALUES ($1, $2, $3, $4, $5, COALESCE($6, 15), $7, COALESCE($8, 0), COALESCE($9, TRUE))
       RETURNING semi_product_id AS "semiProductId",
                 semi_product_code AS "semiProductCode",
                 semi_product_name AS "semiProductName",
                 output_unit AS "outputUnit",
                 batch_standard_output AS "batchStandardOutput",
                 shelf_life_hours AS "shelfLifeHours",
                 prep_time_minutes AS "prepTimeMinutes",
                 storage_guide AS "storageGuide",
                 standard_cost_per_unit AS "standardCostPerUnit",
                 is_active AS "isActive",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.semiProductCode,
        input.semiProductName,
        input.outputUnit,
        input.batchStandardOutput,
        input.shelfLifeHours,
        input.prepTimeMinutes ?? null,
        input.storageGuide ?? null,
        input.standardCostPerUnit ?? null,
        input.isActive ?? null,
      ],
    );
    return requireRow(result.rows, 'Semi-product');
  }

  async updateSemiProduct(id: number, input: SemiProductPatch) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let index = 1;
    const add = (column: string, value: unknown) => {
      fields.push(`${column} = $${index++}`);
      values.push(value);
    };

    if (input.semiProductCode !== undefined) add('semi_product_code', input.semiProductCode);
    if (input.semiProductName !== undefined) add('semi_product_name', input.semiProductName);
    if (input.outputUnit !== undefined) add('output_unit', input.outputUnit);
    if (input.batchStandardOutput !== undefined) add('batch_standard_output', input.batchStandardOutput);
    if (input.shelfLifeHours !== undefined) add('shelf_life_hours', input.shelfLifeHours);
    if (input.prepTimeMinutes !== undefined) add('prep_time_minutes', input.prepTimeMinutes);
    if (input.storageGuide !== undefined) add('storage_guide', input.storageGuide);
    if (input.standardCostPerUnit !== undefined) add('standard_cost_per_unit', input.standardCostPerUnit);
    if (input.isActive !== undefined) add('is_active', input.isActive);
    if (fields.length === 0) return this.getSemiProductById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE semi_product
          SET ${fields.join(', ')}
        WHERE semi_product_id = $${index} AND deleted_at IS NULL
        RETURNING semi_product_id AS "semiProductId",
                  semi_product_code AS "semiProductCode",
                  semi_product_name AS "semiProductName",
                  output_unit AS "outputUnit",
                  batch_standard_output AS "batchStandardOutput",
                  shelf_life_hours AS "shelfLifeHours",
                  prep_time_minutes AS "prepTimeMinutes",
                  storage_guide AS "storageGuide",
                  standard_cost_per_unit AS "standardCostPerUnit",
                  is_active AS "isActive",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Semi-product');
  }

  async deleteSemiProduct(id: number) {
    const result = await this.database.query(
      `UPDATE semi_product
          SET deleted_at = CURRENT_TIMESTAMP, is_active = FALSE
        WHERE semi_product_id = $1 AND deleted_at IS NULL
        RETURNING semi_product_id AS "semiProductId",
                  semi_product_code AS "semiProductCode",
                  semi_product_name AS "semiProductName",
                  output_unit AS "outputUnit",
                  batch_standard_output AS "batchStandardOutput",
                  shelf_life_hours AS "shelfLifeHours",
                  prep_time_minutes AS "prepTimeMinutes",
                  storage_guide AS "storageGuide",
                  standard_cost_per_unit AS "standardCostPerUnit",
                  is_active AS "isActive"`,
      [id],
    );
    return requireRow(result.rows, 'Semi-product');
  }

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

  async createRecipe(input: CreateRecipeDto) {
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

  async updateRecipe(id: number, input: RecipePatch) {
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

  async createRecipeDetail(input: CreateRecipeDetailDto) {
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

  async updateRecipeDetail(id: number, input: RecipeDetailPatch) {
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

  async createProductSize(input: CreateProductSizeDto) {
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

  async updateProductSize(id: number, input: ProductSizePatch) {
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

  async findAllowedToppings() {
    const result = await this.database.query(
      `SELECT product_id AS "productId", topping_id AS "toppingId"
         FROM product_allowed_topping
        ORDER BY product_id, topping_id`,
    );
    return result.rows;
  }

  async getAllowedTopping(productId: number, toppingId: number) {
    const result = await this.database.query(
      `SELECT product_id AS "productId", topping_id AS "toppingId"
         FROM product_allowed_topping
        WHERE product_id = $1 AND topping_id = $2`,
      [productId, toppingId],
    );
    return requireRow(result.rows, 'Allowed topping');
  }

  async createAllowedTopping(input: CreateAllowedToppingDto) {
    const result = await this.database.query(
      `INSERT INTO product_allowed_topping (product_id, topping_id)
       VALUES ($1, $2)
       ON CONFLICT (product_id, topping_id) DO NOTHING
       RETURNING product_id AS "productId", topping_id AS "toppingId"`,
      [input.productId, input.toppingId],
    );
    return result.rows[0]
      ?? this.getAllowedTopping(input.productId, input.toppingId);
  }

  async updateAllowedTopping(
    currentProductId: number,
    currentToppingId: number,
    input: CreateAllowedToppingDto,
  ) {
    const result = await this.database.query(
      `UPDATE product_allowed_topping
          SET product_id = $1, topping_id = $2
        WHERE product_id = $3 AND topping_id = $4
        RETURNING product_id AS "productId", topping_id AS "toppingId"`,
      [input.productId, input.toppingId, currentProductId, currentToppingId],
    );
    return requireRow(result.rows, 'Allowed topping');
  }

  async deleteAllowedTopping(productId: number, toppingId: number) {
    const result = await this.database.query(
      `DELETE FROM product_allowed_topping
        WHERE product_id = $1 AND topping_id = $2
        RETURNING product_id AS "productId", topping_id AS "toppingId"`,
      [productId, toppingId],
    );
    return requireRow(result.rows, 'Allowed topping');
  }
}
