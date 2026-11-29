import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type {
  CreateIngredientDto,
  UpdateIngredientDto,
} from './catalog.dto.js';

const ingredientSelect = `
  SELECT ingredient_id AS "ingredientId",
         ingredient_code AS "ingredientCode",
         ingredient_name AS "ingredientName",
         unit,
         default_unit_cost AS "defaultUnitCost",
         loss_tolerance_percentage AS "lossTolerancePercentage",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM ingredient`;

@Injectable()
export class Ingredient {
  ingredient_id!: number;
  ingredient_code!: string;
  ingredient_name!: string;
  unit!: string;
  default_unit_cost!: number | string;
  loss_tolerance_percentage!: number | string;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${ingredientSelect}
       WHERE deleted_at IS NULL
       ORDER BY ingredient_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${ingredientSelect}
       WHERE ingredient_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Ingredient');
  }

  async create(input: CreateIngredientDto) {
    const result = await this.database.query(
      `INSERT INTO ingredient (
         ingredient_code, ingredient_name, unit, default_unit_cost,
         loss_tolerance_percentage
       ) VALUES ($1, $2, $3, COALESCE($4, 0), COALESCE($5, 5))
       RETURNING ingredient_id AS "ingredientId",
                 ingredient_code AS "ingredientCode",
                 ingredient_name AS "ingredientName",
                 unit,
                 default_unit_cost AS "defaultUnitCost",
                 loss_tolerance_percentage AS "lossTolerancePercentage",
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.ingredientCode,
        input.ingredientName,
        input.unit,
        input.defaultUnitCost ?? null,
        input.lossTolerancePercentage ?? null,
      ],
    );
    return requireRow(result.rows, 'Ingredient');
  }

  async update(id: number, input: UpdateIngredientDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.ingredientCode !== undefined) {
      fields.push(`ingredient_code = $${paramIndex++}`);
      values.push(input.ingredientCode);
    }
    if (input.ingredientName !== undefined) {
      fields.push(`ingredient_name = $${paramIndex++}`);
      values.push(input.ingredientName);
    }
    if (input.unit !== undefined) {
      fields.push(`unit = $${paramIndex++}`);
      values.push(input.unit);
    }
    if (input.defaultUnitCost !== undefined) {
      fields.push(`default_unit_cost = $${paramIndex++}`);
      values.push(input.defaultUnitCost);
    }
    if (input.lossTolerancePercentage !== undefined) {
      fields.push(`loss_tolerance_percentage = $${paramIndex++}`);
      values.push(input.lossTolerancePercentage);
    }
    if (fields.length === 0) return this.getById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE ingredient
          SET ${fields.join(', ')}
        WHERE ingredient_id = $${paramIndex} AND deleted_at IS NULL
        RETURNING ingredient_id AS "ingredientId",
                  ingredient_code AS "ingredientCode",
                  ingredient_name AS "ingredientName",
                  unit,
                  default_unit_cost AS "defaultUnitCost",
                  loss_tolerance_percentage AS "lossTolerancePercentage",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Ingredient');
  }

  async delete(id: number) {
    const result = await this.database.query(
      `UPDATE ingredient
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE ingredient_id = $1 AND deleted_at IS NULL
        RETURNING ingredient_id AS "ingredientId",
                  ingredient_code AS "ingredientCode",
                  ingredient_name AS "ingredientName",
                  unit,
                  default_unit_cost AS "defaultUnitCost",
                  loss_tolerance_percentage AS "lossTolerancePercentage",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt",
                  deleted_at AS "deletedAt"`,
      [id],
    );
    return requireRow(result.rows, 'Ingredient');
  }
}
