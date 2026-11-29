import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { TransactionalDatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import type {
  CreateSupplierDto,
  SupplierItemInputDto,
  UpdateSupplierDto,
} from './catalog.dto.js';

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
export class Supplier {
  supplier_id!: number;
  supplier_code!: string;
  supplier_name!: string;
  phone_number!: string | null;
  contact_person!: string | null;
  email!: string | null;
  bank_account_number!: string | null;
  bank_name!: string | null;
  address!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: TransactionalDatabaseClient) {}

  async findAll() {
    const result = await this.database.query(
      `${supplierSelect}
       WHERE deleted_at IS NULL
       ORDER BY supplier_id`,
    );
    return result.rows;
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${supplierSelect}
       WHERE supplier_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return requireRow(result.rows, 'Supplier');
  }

  async create(input: CreateSupplierDto) {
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

  async update(id: number, input: UpdateSupplierDto) {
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
    if (fields.length === 0) return this.getById(id);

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

  async saveWithItems(
    id: number | null,
    input: CreateSupplierDto,
    items: SupplierItemInputDto[],
  ) {
    const itemTargets = new Set<string>();
    for (const item of items) {
      const target = item.itemType === 'INGREDIENT'
        ? `ingredient:${item.ingredientId}`
        : `product:${item.productId}`;
      if (itemTargets.has(target)) {
        throw new BadRequestException('Không thể thêm một mặt hàng nhiều lần cho cùng nhà cung cấp.');
      }
      itemTargets.add(target);
    }

    return this.database.transaction(async database => {
      const supplierResult = id === null
        ? await database.query(
          `INSERT INTO supplier (
             supplier_code, supplier_name, phone_number, contact_person,
             email, bank_account_number, bank_name, address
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
        )
        : await database.query(
          `UPDATE supplier
              SET supplier_code = $1,
                  supplier_name = $2,
                  phone_number = $3,
                  contact_person = $4,
                  email = $5,
                  bank_account_number = $6,
                  bank_name = $7,
                  address = $8
            WHERE supplier_id = $9 AND deleted_at IS NULL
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
            id,
          ],
        );
      const supplier = requireRow(supplierResult.rows, 'Supplier');
      const ingredientIds = items
        .filter(item => item.itemType === 'INGREDIENT')
        .map(item => item.ingredientId);
      const productIds = items
        .filter(item => item.itemType === 'PRODUCT')
        .map(item => item.productId);

      await database.query(
        `UPDATE supplier_item
            SET deleted_at = CURRENT_TIMESTAMP
          WHERE supplier_id = $1
            AND deleted_at IS NULL
            AND (
              (item_type = 'INGREDIENT' AND NOT (ingredient_id = ANY($2::int[])))
              OR (item_type = 'PRODUCT' AND NOT (product_id = ANY($3::int[])))
            )`,
        [supplier.supplierId, ingredientIds, productIds],
      );

      for (const item of items) {
        const isIngredient = item.itemType === 'INGREDIENT';
        await database.query(
          isIngredient
            ? `INSERT INTO supplier_item (
                 supplier_id, item_type, ingredient_id, product_id, unit_cost
               ) VALUES ($1, 'INGREDIENT', $2, NULL, $3)
               ON CONFLICT (supplier_id, ingredient_id)
               DO UPDATE SET unit_cost = EXCLUDED.unit_cost,
                             deleted_at = NULL`
            : `INSERT INTO supplier_item (
                 supplier_id, item_type, ingredient_id, product_id, unit_cost
               ) VALUES ($1, 'PRODUCT', NULL, $2, $3)
               ON CONFLICT (supplier_id, product_id)
               DO UPDATE SET unit_cost = EXCLUDED.unit_cost,
                             deleted_at = NULL`,
          [
            supplier.supplierId,
            isIngredient ? item.ingredientId : item.productId,
            item.unitCost,
          ],
        );
      }

      const itemsResult = await database.query(
        `${supplierItemSelect}
         WHERE supplier_id = $1 AND deleted_at IS NULL
         ORDER BY supplier_item_id`,
        [supplier.supplierId],
      );
      return { supplier, items: itemsResult.rows };
    });
  }

  async delete(id: number) {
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
}
