import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type {
  CreateSupplierItemDto,
  UpdateSupplierItemDto,
} from './catalog.dto.js';

const supplierItemSelect = `
  SELECT supplier_item_id AS "supplierItemId",
         supplier_id AS "supplierId",
         item_type AS "itemType",
         ingredient_id AS "ingredientId",
         product_id AS "productId",
         unit_cost AS "unitCost",
         effective_date AS "effectiveDate",
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM supplier_item`;

@Injectable()
export class SupplierItem {
  supplier_item_id!: number;
  supplier_id!: number;
  item_type!: 'INGREDIENT' | 'PRODUCT';
  ingredient_id!: number | null;
  product_id!: number | null;
  unit_cost!: number | string;
  effective_date!: Date | string;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${supplierItemSelect}
       WHERE deleted_at IS NULL
       ORDER BY supplier_item_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${supplierItemSelect}
       WHERE supplier_item_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Supplier item');
  }

  async create(input: CreateSupplierItemDto) {
    if (
      input.itemType === 'INGREDIENT'
      && input.ingredientId != null
      && input.productId == null
    ) {
      const result = await this.database.query(
        `INSERT INTO supplier_item (
           supplier_id, item_type, ingredient_id, product_id, unit_cost,
           effective_date
         ) VALUES ($1, 'INGREDIENT', $2, NULL, $3, COALESCE($4, CURRENT_DATE))
         ON CONFLICT (supplier_id, ingredient_id)
         DO UPDATE SET unit_cost = EXCLUDED.unit_cost,
                       effective_date = EXCLUDED.effective_date,
                       deleted_at = NULL
         RETURNING supplier_item_id AS "supplierItemId",
                   supplier_id AS "supplierId",
                   item_type AS "itemType",
                   ingredient_id AS "ingredientId",
                   product_id AS "productId",
                   unit_cost AS "unitCost",
                   effective_date AS "effectiveDate",
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"`,
        [
          input.supplierId,
          input.ingredientId,
          input.unitCost,
          input.effectiveDate ?? null,
        ],
      );
      return requireRow(result.rows, 'Supplier item');
    }

    if (
      input.itemType === 'PRODUCT'
      && input.productId != null
      && input.ingredientId == null
    ) {
      const result = await this.database.query(
        `INSERT INTO supplier_item (
           supplier_id, item_type, ingredient_id, product_id, unit_cost,
           effective_date
         ) VALUES ($1, 'PRODUCT', NULL, $2, $3, COALESCE($4, CURRENT_DATE))
         ON CONFLICT (supplier_id, product_id)
         DO UPDATE SET unit_cost = EXCLUDED.unit_cost,
                       effective_date = EXCLUDED.effective_date,
                       deleted_at = NULL
         RETURNING supplier_item_id AS "supplierItemId",
                   supplier_id AS "supplierId",
                   item_type AS "itemType",
                   ingredient_id AS "ingredientId",
                   product_id AS "productId",
                   unit_cost AS "unitCost",
                   effective_date AS "effectiveDate",
                   created_at AS "createdAt",
                   updated_at AS "updatedAt"`,
        [
          input.supplierId,
          input.productId,
          input.unitCost,
          input.effectiveDate ?? null,
        ],
      );
      return requireRow(result.rows, 'Supplier item');
    }

    throw new BadRequestException(
      'Supplier item type must match exactly one ingredient or product.',
    );
  }

  async update(id: number, input: UpdateSupplierItemDto) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.unitCost !== undefined) {
      fields.push(`unit_cost = $${paramIndex++}`);
      values.push(input.unitCost);
    }
    if (input.effectiveDate !== undefined) {
      fields.push(`effective_date = $${paramIndex++}`);
      values.push(input.effectiveDate);
    }
    if (fields.length === 0) return this.getById(id);

    values.push(id);
    const result = await this.database.query(
      `UPDATE supplier_item
          SET ${fields.join(', ')}
        WHERE supplier_item_id = $${paramIndex} AND deleted_at IS NULL
        RETURNING supplier_item_id AS "supplierItemId",
                  supplier_id AS "supplierId",
                  item_type AS "itemType",
                  ingredient_id AS "ingredientId",
                  product_id AS "productId",
                  unit_cost AS "unitCost",
                  effective_date AS "effectiveDate",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Supplier item');
  }

  async delete(id: number) {
    const result = await this.database.query(
      `UPDATE supplier_item
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE supplier_item_id = $1 AND deleted_at IS NULL
        RETURNING supplier_item_id AS "supplierItemId",
                  supplier_id AS "supplierId",
                  item_type AS "itemType",
                  ingredient_id AS "ingredientId",
                  product_id AS "productId",
                  unit_cost AS "unitCost",
                  effective_date AS "effectiveDate",
                  created_at AS "createdAt",
                  updated_at AS "updatedAt",
                  deleted_at AS "deletedAt"`,
      [id],
    );
    return requireRow(result.rows, 'Supplier item');
  }
}
