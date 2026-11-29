import { randomUUID } from 'node:crypto';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../../database/database.module.js';
import type { DatabaseClient } from '../../../database/database.types.js';
import type {
  InventoryBatchQueryDto,
  InventoryStockQueryDto,
} from './dto/batch.dto.js';
import type { CreateImportBatchDto } from './dto/create-batch.dto.js';
import type { UpdateBatchStockDto } from './dto/update-batch-stock.dto.js';

const batchSelect = `
  SELECT ib.batch_id AS "batchId",
         ib.batch_code AS "batchCode",
         ib.branch_id AS "branchId",
         b.branch_name AS "branchName",
         ib.ticket_id AS "ticketId",
         COALESCE(t.ticket_code, transfer_ticket.transfer_code) AS "ticketCode",
         t.supplier_id AS "supplierId",
         COALESCE(t.supplier_name_snapshot, 'Điều chuyển nội bộ') AS "supplierName",
         ib.item_type AS "itemType",
         ib.product_id AS "productId",
         ib.ingredient_id AS "ingredientId",
         ib.item_name_snapshot AS "itemName",
         ib.item_unit_snapshot AS "unit",
         ib.quantity,
         ib.remaining_quantity AS "remainingQuantity",
         ib.import_date AS "importDate",
         ib.manufactured_date AS "manufacturedDate",
         ib.expiry_date AS "expiryDate",
         ib.unit_cost AS "unitCost",
         ib.processing_status AS "processingStatus",
         ib.created_at AS "createdAt",
         ib.updated_at AS "updatedAt"
    FROM inventory_batch ib
    JOIN branch b ON b.branch_id = ib.branch_id
    LEFT JOIN inventory_import_ticket t ON t.ticket_id = ib.ticket_id
    LEFT JOIN inventory_transfer_detail transfer_detail
      ON transfer_detail.transfer_detail_id = ib.source_transfer_detail_id
    LEFT JOIN inventory_transfer_ticket transfer_ticket
      ON transfer_ticket.transfer_id = transfer_detail.transfer_id`;

@Injectable()
export class InventoryBatch {
  batch_id!: number;
  batch_code!: string;
  branch_id!: number;
  ticket_id!: number | null;
  source_transfer_detail_id!: number | null;
  item_type!: 'INGREDIENT' | 'PRODUCT';
  product_id!: number | null;
  ingredient_id!: number | null;
  item_name_snapshot!: string;
  item_unit_snapshot!: string;
  quantity!: number | string;
  remaining_quantity!: number | string;
  import_date!: Date | string;
  manufactured_date!: Date | string | null;
  expiry_date!: Date | string;
  unit_cost!: number | string;
  processing_status!: 'active' | 'expired' | 'disposed' | 'depleted';
  created_at!: Date | string;
  updated_at!: Date | string;
  deleted_at!: Date | string | null;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  createBatches(input: CreateImportBatchDto[], defaultImportDate: string) {
    return input.map((batch) => {
      const hasIngredient = batch.ingredientId != null;
      const hasProduct = batch.productId != null;
      const targetMatches = batch.itemType === 'INGREDIENT'
        ? hasIngredient && !hasProduct
        : hasProduct && !hasIngredient;

      if (!targetMatches) {
        throw new BadRequestException(
          'Each import batch must reference exactly one ingredient or product matching its item type.',
        );
      }

      const importDate = batch.importDate ?? defaultImportDate;
      if (
        batch.expiryDate < importDate
        || (batch.manufacturedDate !== undefined
          && batch.manufacturedDate !== null
          && (
            batch.manufacturedDate > batch.expiryDate
            || batch.manufacturedDate > importDate
          ))
      ) {
        throw new BadRequestException(
          'Batch dates must satisfy manufactured date <= import date <= expiry date.',
        );
      }

      return {
        ...batch,
        importDate,
        batchCode: `LOT-${randomUUID()}`,
      };
    });
  }

  async findStock(query: InventoryStockQueryDto) {
    const result = await this.database.query(
      `WITH inventory_items AS (
         SELECT branch.branch_id,
                branch.branch_name,
                'INGREDIENT'::varchar AS item_type,
                ingredient.ingredient_id,
                NULL::int AS product_id,
                ingredient.ingredient_code AS item_code,
                ingredient.ingredient_name AS item_name,
                ingredient.unit,
                'Nguyên liệu'::varchar AS category_name,
                NULL::numeric AS retail_price,
                COALESCE(threshold.min_threshold, 0) AS min_threshold
           FROM branch
           CROSS JOIN ingredient
           LEFT JOIN branch_inventory_threshold threshold
             ON threshold.branch_id = branch.branch_id
            AND threshold.item_type = 'INGREDIENT'
            AND threshold.ingredient_id = ingredient.ingredient_id
          WHERE branch.deleted_at IS NULL
            AND ingredient.deleted_at IS NULL
         UNION ALL
         SELECT branch.branch_id,
                branch.branch_name,
                'PRODUCT'::varchar AS item_type,
                NULL::int AS ingredient_id,
                product.product_id,
                product.product_code AS item_code,
                product.product_name AS item_name,
                product.unit,
                COALESCE(category.category_name, 'Chưa phân loại') AS category_name,
                product.price AS retail_price,
                COALESCE(threshold.min_threshold, 0) AS min_threshold
           FROM branch
           CROSS JOIN product
           LEFT JOIN category ON category.category_id = product.category_id
           LEFT JOIN branch_inventory_threshold threshold
             ON threshold.branch_id = branch.branch_id
            AND threshold.item_type = 'PRODUCT'
            AND threshold.product_id = product.product_id
          WHERE branch.deleted_at IS NULL
            AND product.deleted_at IS NULL
            AND product.processing_status = 'active'
       )
       SELECT item.branch_id AS "branchId",
              item.branch_name AS "branchName",
              item.item_type AS "itemType",
              item.product_id AS "productId",
              item.ingredient_id AS "ingredientId",
              item.item_code AS "itemCode",
              item.item_name AS "itemName",
              item.unit,
              item.category_name AS "categoryName",
              item.retail_price AS "retailPrice",
              stock.remaining_quantity AS "remainingQuantity",
              stock.active_batch_count AS "activeBatchCount",
              stock.nearest_expiry_date AS "nearestExpiryDate",
              item.min_threshold AS "minThreshold",
              stock.average_unit_cost AS "averageUnitCost",
              stock.inventory_value AS "inventoryValue",
              stock.expiring_soon_batch_count AS "expiringSoonBatchCount"
         FROM inventory_items item
         LEFT JOIN LATERAL (
           SELECT COALESCE(SUM(batch.remaining_quantity), 0) AS remaining_quantity,
                  (COUNT(batch.batch_id))::int AS active_batch_count,
                  MIN(batch.expiry_date) AS nearest_expiry_date,
                  COALESCE(
                    SUM(batch.remaining_quantity * batch.unit_cost)
                      / NULLIF(SUM(batch.remaining_quantity), 0),
                    0
                  ) AS average_unit_cost,
                  COALESCE(SUM(batch.remaining_quantity * batch.unit_cost), 0) AS inventory_value,
                  (COUNT(batch.batch_id) FILTER (
                    WHERE batch.expiry_date <= CURRENT_DATE + 7
                  ))::int AS expiring_soon_batch_count
             FROM inventory_batch batch
            WHERE batch.branch_id = item.branch_id
              AND batch.item_type = item.item_type
              AND batch.deleted_at IS NULL
              AND batch.processing_status = 'active'
              AND batch.remaining_quantity > 0
              AND batch.expiry_date >= CURRENT_DATE
              AND (
                (item.item_type = 'INGREDIENT' AND batch.ingredient_id = item.ingredient_id)
                OR (item.item_type = 'PRODUCT' AND batch.product_id = item.product_id)
              )
         ) stock ON TRUE
        WHERE ($1::int IS NULL OR item.branch_id = $1)
          AND ($2::varchar IS NULL OR item.item_type = $2)
        ORDER BY item.branch_name, item.item_type, item.item_name`,
      [query.branchId ?? null, query.itemType ?? null],
    );
    return result.rows;
  }

  async findBatches(query: InventoryBatchQueryDto) {
    const result = await this.database.query(
      `${batchSelect}
       WHERE ib.deleted_at IS NULL
         AND ($1::int IS NULL OR ib.branch_id = $1)
         AND ($2::varchar IS NULL OR ib.item_type = $2)
         AND ($3::varchar IS NULL OR ib.processing_status = $3)
       ORDER BY ib.expiry_date, ib.batch_id`,
      [
        query.branchId ?? null,
        query.itemType ?? null,
        query.processingStatus ?? null,
      ],
    );
    return result.rows;
  }

  async deductStock(input: {
    branchId: number;
    itemType: 'INGREDIENT' | 'PRODUCT';
    itemId: number;
    quantity: number;
  }) {
    const result = await this.database.query(
      `WITH locked_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.remaining_quantity, batch.expiry_date
           FROM inventory_batch batch
          WHERE batch.branch_id = $1
            AND batch.item_type = $2
            AND CASE
                  WHEN $2 = 'PRODUCT' THEN batch.product_id = $3
                  ELSE batch.ingredient_id = $3
                END
            AND batch.deleted_at IS NULL
            AND batch.processing_status = 'active'
            AND batch.remaining_quantity > 0
            AND batch.expiry_date >= CURRENT_DATE
          ORDER BY batch.expiry_date, batch.batch_id
          FOR UPDATE OF batch
       ),
       allocations AS (
         SELECT batch.*,
                SUM(batch.remaining_quantity) OVER () AS available_quantity,
                COALESCE(
                  SUM(batch.remaining_quantity) OVER (
                    ORDER BY batch.expiry_date, batch.batch_id
                    ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
                  ),
                  0
                ) AS prior_quantity
           FROM locked_batches batch
       ),
       updated_batches AS (
         UPDATE inventory_batch batch
            SET remaining_quantity =
                  batch.remaining_quantity - LEAST(
                    batch.remaining_quantity,
                    GREATEST($4::numeric - allocation.prior_quantity, 0)
                  ),
                processing_status = CASE
                  WHEN batch.remaining_quantity - LEAST(
                    batch.remaining_quantity,
                    GREATEST($4::numeric - allocation.prior_quantity, 0)
                  ) = 0 THEN 'depleted'
                  ELSE 'active'
                END
           FROM allocations allocation
          WHERE batch.batch_id = allocation.batch_id
            AND allocation.available_quantity >= $4
            AND allocation.prior_quantity < $4
         RETURNING batch.batch_id, batch.batch_code, batch.remaining_quantity,
                   batch.processing_status
       )
       SELECT updated.batch_id AS "batchId",
              updated.batch_code AS "batchCode",
              updated.remaining_quantity AS "remainingQuantity",
              updated.processing_status AS "processingStatus"
         FROM updated_batches updated`,
      [input.branchId, input.itemType, input.itemId, input.quantity],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException('Không đủ tồn kho khả dụng để xuất theo FEFO.');
    }
    return result.rows;
  }

  async returnStock(input: {
    branchId: number;
    batchId: number;
    quantity: number;
  }) {
    const result = await this.database.query(
      `UPDATE inventory_batch batch
          SET remaining_quantity = batch.remaining_quantity + $3,
              processing_status = CASE
                WHEN batch.expiry_date < CURRENT_DATE THEN 'expired'
                ELSE 'active'
              END
        WHERE batch.batch_id = $2
          AND batch.branch_id = $1
          AND batch.deleted_at IS NULL
          AND batch.processing_status IN ('active', 'expired', 'depleted')
          AND batch.remaining_quantity + $3 <= batch.quantity
      RETURNING batch.batch_id AS "batchId",
                batch.batch_code AS "batchCode",
                batch.remaining_quantity AS "remainingQuantity",
                batch.processing_status AS "processingStatus"`,
      [input.branchId, input.batchId, input.quantity],
    );
    const batch = result.rows[0];
    if (!batch) {
      throw new BadRequestException(
        'Không thể hoàn tồn: lô không hợp lệ hoặc số lượng hoàn vượt số lượng nhập ban đầu.',
      );
    }
    return batch;
  }

  async adjustBatchStock(input: {
    branchId: number;
    batchId: number;
    physicalQuantity: number;
  }) {
    const result = await this.database.query(
      `UPDATE inventory_batch batch
          SET remaining_quantity = $3,
              processing_status = CASE
                WHEN $3::numeric = 0 THEN 'depleted'
                WHEN batch.expiry_date < CURRENT_DATE THEN 'expired'
                ELSE 'active'
              END
        WHERE batch.batch_id = $2
          AND batch.branch_id = $1
          AND batch.deleted_at IS NULL
          AND $3::numeric <= batch.quantity
      RETURNING batch.batch_id AS "batchId",
                batch.batch_code AS "batchCode",
                batch.remaining_quantity AS "remainingQuantity",
                batch.processing_status AS "processingStatus"`,
      [input.branchId, input.batchId, input.physicalQuantity],
    );
    const batch = result.rows[0];
    if (!batch) {
      throw new BadRequestException(
        'Không thể điều chỉnh tồn: lô không hợp lệ hoặc số lượng vượt số lượng nhập ban đầu.',
      );
    }
    return batch;
  }

  async disposeStock(
    branchId: number,
    details: Array<{ batchId: number; quantity: number }>,
  ) {
    const batchIds = details.map((detail) => detail.batchId);
    if (new Set(batchIds).size !== batchIds.length) {
      throw new BadRequestException('Each inventory batch can be disposed only once per operation.');
    }
    const result = await this.database.query(
      `WITH input_details AS (
         SELECT (line.value ->> 'batchId')::int AS batch_id,
                (line.value ->> 'quantity')::numeric AS quantity
           FROM jsonb_array_elements($2::jsonb) AS line(value)
       ),
       locked_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.remaining_quantity, batch.expiry_date
           FROM inventory_batch batch
           JOIN input_details detail ON detail.batch_id = batch.batch_id
          WHERE batch.branch_id = $1
            AND batch.deleted_at IS NULL
            AND batch.processing_status IN ('active', 'expired')
            AND batch.remaining_quantity >= detail.quantity
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       detail_summary AS (
         SELECT COUNT(*) AS line_count, COUNT(batch.batch_id) AS valid_line_count
           FROM input_details detail
           LEFT JOIN locked_batches batch ON batch.batch_id = detail.batch_id
       ),
       updated_batches AS (
         UPDATE inventory_batch batch
            SET remaining_quantity = batch.remaining_quantity - detail.quantity,
                processing_status = CASE
                  WHEN batch.remaining_quantity - detail.quantity = 0 THEN 'disposed'
                  WHEN batch.expiry_date < CURRENT_DATE THEN 'expired'
                  ELSE 'active'
                END
           FROM input_details detail
           JOIN locked_batches locked ON locked.batch_id = detail.batch_id
          WHERE batch.batch_id = detail.batch_id
            AND (SELECT line_count FROM detail_summary) =
                (SELECT valid_line_count FROM detail_summary)
         RETURNING batch.batch_id AS "batchId",
                   batch.batch_code AS "batchCode",
                   batch.remaining_quantity AS "remainingQuantity",
                   batch.processing_status AS "processingStatus"
       )
       SELECT * FROM updated_batches`,
      [branchId, JSON.stringify(details)],
    );
    if (result.rows.length !== details.length) {
      throw new BadRequestException(
        'Không thể trừ tồn: một hoặc nhiều lô không hợp lệ hoặc không đủ số lượng.',
      );
    }
    return result.rows;
  }

  adjustStock(input: {
    branchId: number;
    batchId: number;
    stock: UpdateBatchStockDto;
  }) {
    return this.adjustBatchStock({
      branchId: input.branchId,
      batchId: input.batchId,
      physicalQuantity: input.stock.physicalQuantity,
    });
  }

}
