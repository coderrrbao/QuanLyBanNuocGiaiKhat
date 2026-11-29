import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  type CreateSemiProductRequest,
  type UpdateSemiProductRequest,
} from './product.validator.js';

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

@Injectable()
export class SemiProduct {
  semi_product_id!: number;
  semi_product_code!: string;
  semi_product_name!: string;
  output_unit!: string;
  batch_standard_output!: number | string;
  shelf_life_hours!: number | string;
  prep_time_minutes!: number;
  storage_guide!: string | null;
  standard_cost_per_unit!: number | string | null;
  is_active!: boolean;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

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

async createSemiProduct(input: CreateSemiProductRequest) {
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

async updateSemiProduct(id: number, input: UpdateSemiProductRequest) {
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

}
