import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';

export type IngredientInput = {
  ingredientCode?: string;
  ingredientName?: string;
  unit?: string;
  defaultUnitCost?: number;
  lossTolerancePercentage?: number;
};

export type SupplierInput = {
  supplierCode?: string;
  supplierName?: string;
  phoneNumber?: string | null;
  contactPerson?: string | null;
  email?: string | null;
  bankAccountNumber?: string | null;
  bankName?: string | null;
  address?: string | null;
};

export type SupplierItemInput = {
  supplierId?: number;
  itemType?: 'INGREDIENT' | 'PRODUCT';
  ingredientId?: number | null;
  productId?: number | null;
  unitCost?: number;
  effectiveDate?: string;
};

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

const supplierSelect = `
  SELECT supplier_id AS "supplierId",
         supplier_code AS "supplierCode",
         supplier_name AS "supplierName",
         phone_number AS "phoneNumber",
         contact_person AS "contactPerson",
         email,
         bank_account_number AS "bankAccountNumber",
         bank_name AS "bankName",
         address,
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM supplier`;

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
export class CatalogRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findCategories() {
    const result = await this.database.query(
      `SELECT category_id AS "categoryId",
              category_code AS "categoryCode",
              category_name AS "categoryName",
              created_at AS "createdAt",
              updated_at AS "updatedAt"
         FROM category
        WHERE deleted_at IS NULL
        ORDER BY category_name`,
    );
    return result.rows;
  }

  async findIngredients() {
    const result = await this.database.query(
      `${ingredientSelect}
       WHERE deleted_at IS NULL
       ORDER BY ingredient_id`,
    );
    return result.rows;
  }

  async getIngredientById(id: number) {
    const result = await this.database.query(
      `${ingredientSelect}
       WHERE ingredient_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Ingredient');
  }

  async createIngredient(input: IngredientInput) {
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

  async updateIngredient(id: number, input: IngredientInput) {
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
    if (fields.length === 0) {
      return this.getIngredientById(id);
    }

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

  async deleteIngredient(id: number) {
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

  async findSuppliers() {
    const result = await this.database.query(
      `${supplierSelect}
       WHERE deleted_at IS NULL
       ORDER BY supplier_id`,
    );
    return result.rows;
  }

  async getSupplierById(id: number) {
    const result = await this.database.query(
      `${supplierSelect}
       WHERE supplier_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Supplier');
  }

  async createSupplier(input: SupplierInput) {
    const result = await this.database.query(
      `INSERT INTO supplier (
         supplier_code, supplier_name,
         phone_number, contact_person, email, bank_account_number,
         bank_name, address
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING supplier_id AS "supplierId",
                 supplier_code AS "supplierCode",
                 supplier_name AS "supplierName",
                 phone_number AS "phoneNumber",
                 contact_person AS "contactPerson",
                 email,
                 bank_account_number AS "bankAccountNumber",
                 bank_name AS "bankName",
                 address,
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      [
        input.supplierCode,
        input.supplierName,
        input.phoneNumber ?? null,
        input.contactPerson ?? null,
        input.email ?? null,
        input.bankAccountNumber ?? null,
        input.bankName ?? null,
        input.address ?? null,
      ],
    );
    return requireRow(result.rows, 'Supplier');
  }

  async updateSupplier(id: number, input: SupplierInput) {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramIndex = 1;

    if (input.supplierCode !== undefined) {
      fields.push(`supplier_code = $${paramIndex++}`);
      values.push(input.supplierCode);
    }
    if (input.supplierName !== undefined) {
      fields.push(`supplier_name = $${paramIndex++}`);
      values.push(input.supplierName);
    }
    if (input.phoneNumber !== undefined) {
      fields.push(`phone_number = $${paramIndex++}`);
      values.push(input.phoneNumber);
    }
    if (input.contactPerson !== undefined) {
      fields.push(`contact_person = $${paramIndex++}`);
      values.push(input.contactPerson);
    }
    if (input.email !== undefined) {
      fields.push(`email = $${paramIndex++}`);
      values.push(input.email);
    }
    if (input.bankAccountNumber !== undefined) {
      fields.push(`bank_account_number = $${paramIndex++}`);
      values.push(input.bankAccountNumber);
    }
    if (input.bankName !== undefined) {
      fields.push(`bank_name = $${paramIndex++}`);
      values.push(input.bankName);
    }
    if (input.address !== undefined) {
      fields.push(`address = $${paramIndex++}`);
      values.push(input.address);
    }
    if (fields.length === 0) {
      return this.getSupplierById(id);
    }

    values.push(id);
    const result = await this.database.query(
      `UPDATE supplier
          SET ${fields.join(', ')}
        WHERE supplier_id = $${paramIndex} AND deleted_at IS NULL
        RETURNING supplier_id AS "supplierId",
                  supplier_code AS "supplierCode",
                  supplier_name AS "supplierName",
                  phone_number AS "phoneNumber",
                  contact_person AS "contactPerson",
                  email,
                  bank_account_number AS "bankAccountNumber",
                  bank_name AS "bankName",
                  address,
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Supplier');
  }

  async deleteSupplier(id: number) {
    const result = await this.database.query(
      `UPDATE supplier
          SET deleted_at = CURRENT_TIMESTAMP
        WHERE supplier_id = $1 AND deleted_at IS NULL
        RETURNING supplier_id AS "supplierId",
                  supplier_code AS "supplierCode",
                  supplier_name AS "supplierName",
                  phone_number AS "phoneNumber",
                  contact_person AS "contactPerson",
                  email,
                  bank_account_number AS "bankAccountNumber",
                  bank_name AS "bankName",
                  address,
                  created_at AS "createdAt",
                  updated_at AS "updatedAt",
                  deleted_at AS "deletedAt"`,
      [id],
    );
    return requireRow(result.rows, 'Supplier');
  }

  async findSupplierItems() {
    const result = await this.database.query(
      `${supplierItemSelect}
       WHERE deleted_at IS NULL
       ORDER BY supplier_item_id`,
    );
    return result.rows;
  }

  async getSupplierItemById(id: number) {
    const result = await this.database.query(
      `${supplierItemSelect}
       WHERE supplier_item_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Supplier item');
  }

  async createSupplierItem(input: SupplierItemInput) {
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

  async updateSupplierItem(id: number, input: SupplierItemInput) {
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
    if (fields.length === 0) {
      return this.getSupplierItemById(id);
    }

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

  async deleteSupplierItem(id: number) {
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
