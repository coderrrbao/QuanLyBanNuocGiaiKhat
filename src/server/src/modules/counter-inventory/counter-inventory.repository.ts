import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import type { CounterInventoryQueryDto } from './dto/counter-inventory-query.dto.js';

@Injectable()
export class CounterInventoryRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  async findStock(query: CounterInventoryQueryDto) {
    const result = await this.database.query(
      `SELECT counter.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              counter.item_type AS "itemType",
              counter.product_id AS "productId",
              counter.ingredient_id AS "ingredientId",
              MAX(batch.item_name_snapshot) AS "itemName",
              MAX(batch.item_unit_snapshot) AS unit,
              COALESCE(
                SUM(counter.remaining_quantity) FILTER (
                  WHERE counter.status = 'ACTIVE'
                    AND counter.remaining_quantity > 0
                    AND counter.expiry_date >= CURRENT_DATE
                ),
                0
              ) AS "remainingQuantity",
              COALESCE(
                SUM(counter.remaining_quantity * batch.unit_cost) FILTER (
                  WHERE counter.status = 'ACTIVE'
                    AND counter.remaining_quantity > 0
                    AND counter.expiry_date >= CURRENT_DATE
                ),
                0
              ) AS "inventoryValue",
              COUNT(*) FILTER (
                WHERE counter.status = 'ACTIVE'
                  AND counter.remaining_quantity > 0
                  AND counter.expiry_date >= CURRENT_DATE
              )::int AS "activeBatchCount",
              MIN(counter.expiry_date) FILTER (
                WHERE counter.status = 'ACTIVE'
                  AND counter.remaining_quantity > 0
                  AND counter.expiry_date >= CURRENT_DATE
              ) AS "nearestExpiryDate"
         FROM counter_inventory counter
         JOIN branch ON branch.branch_id = counter.branch_id
         JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
        WHERE ($1::int IS NULL OR counter.branch_id = $1)
          AND ($2::varchar IS NULL OR counter.item_type = $2)
        GROUP BY counter.branch_id, branch.branch_name, counter.item_type,
                 counter.product_id, counter.ingredient_id
        ORDER BY branch.branch_name, counter.item_type, MAX(batch.item_name_snapshot)`,
      [query.branchId ?? null, query.itemType ?? null],
    );
    return result.rows;
  }

  async findBatches(query: CounterInventoryQueryDto) {
    const result = await this.database.query(
      `SELECT counter.counter_id AS "counterId",
              counter.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              counter.source_batch_id AS "sourceBatchId",
              counter.item_type AS "itemType",
              counter.product_id AS "productId",
              counter.ingredient_id AS "ingredientId",
              batch.item_name_snapshot AS "itemName",
              batch.item_unit_snapshot AS unit,
              counter.batch_code AS "batchCode",
              counter.expiry_date AS "expiryDate",
              counter.exported_quantity AS "exportedQuantity",
              counter.remaining_quantity AS "remainingQuantity",
              batch.unit_cost AS "unitCost",
              counter.status,
              counter.created_at AS "createdAt",
              counter.updated_at AS "updatedAt"
         FROM counter_inventory counter
         JOIN branch ON branch.branch_id = counter.branch_id
         JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
        WHERE ($1::int IS NULL OR counter.branch_id = $1)
          AND ($2::varchar IS NULL OR counter.item_type = $2)
        ORDER BY counter.expiry_date, counter.counter_id`,
      [query.branchId ?? null, query.itemType ?? null],
    );
    return result.rows;
  }

  async exportToCounter(input: {
    branchId: number;
    itemType: 'INGREDIENT' | 'PRODUCT';
    itemId: number;
    quantity: number;
  }) {
    const result = await this.database.query(
      `WITH locked_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.batch_code, batch.item_type,
                batch.product_id, batch.ingredient_id, batch.expiry_date,
                batch.remaining_quantity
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
       allocations AS MATERIALIZED (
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
       eligible_batches AS MATERIALIZED (
         SELECT batch.*,
                LEAST(
                  batch.remaining_quantity,
                  GREATEST($4::numeric - batch.prior_quantity, 0)
                ) AS export_quantity
           FROM allocations batch
          WHERE batch.available_quantity >= $4
            AND batch.prior_quantity < $4
       ),
       updated_back_storage AS (
         UPDATE inventory_batch batch
            SET remaining_quantity = batch.remaining_quantity - eligible.export_quantity,
                processing_status = CASE
                  WHEN batch.remaining_quantity - eligible.export_quantity = 0 THEN 'depleted'
                  ELSE 'active'
                END
           FROM eligible_batches eligible
          WHERE batch.batch_id = eligible.batch_id
         RETURNING batch.batch_id
       ),
       update_summary AS (
         SELECT COUNT(*) AS updated_count FROM updated_back_storage
       ),
       eligible_summary AS (
         SELECT COUNT(*) AS eligible_count FROM eligible_batches
       ),
       inserted_counter_stock AS (
         INSERT INTO counter_inventory (
           branch_id, source_batch_id, item_type, product_id, ingredient_id,
           batch_code, expiry_date, exported_quantity, remaining_quantity, status
         )
         SELECT $1, eligible.batch_id, eligible.item_type,
                eligible.product_id, eligible.ingredient_id,
                eligible.batch_code, eligible.expiry_date,
                eligible.export_quantity, eligible.export_quantity, 'ACTIVE'
           FROM eligible_batches eligible
           CROSS JOIN update_summary updated
           CROSS JOIN eligible_summary expected
          WHERE updated.updated_count = expected.eligible_count
         RETURNING counter_id AS "counterId",
                   source_batch_id AS "sourceBatchId",
                   exported_quantity AS "exportedQuantity"
       )
       SELECT * FROM inserted_counter_stock`,
      [input.branchId, input.itemType, input.itemId, input.quantity],
    );
    if (result.rows.length === 0) {
      throw new BadRequestException(
        'Không đủ tồn kho cửa hàng còn hạn để cấp ra quầy.',
      );
    }
    return result.rows;
  }

  async deductStock(input: {
    branchId: number;
    itemType: 'INGREDIENT' | 'PRODUCT';
    itemId: number;
    quantity: number;
  }) {
    const result = await this.database.query(
      `WITH locked_stock AS MATERIALIZED (
         SELECT counter.counter_id, counter.remaining_quantity,
                counter.expiry_date
           FROM counter_inventory counter
          WHERE counter.branch_id = $1
            AND counter.item_type = $2
            AND CASE
                  WHEN $2 = 'PRODUCT' THEN counter.product_id = $3
                  ELSE counter.ingredient_id = $3
                END
            AND counter.status = 'ACTIVE'
            AND counter.remaining_quantity > 0
            AND counter.expiry_date >= CURRENT_DATE
          ORDER BY counter.expiry_date, counter.counter_id
          FOR UPDATE OF counter
       ),
       allocations AS (
         SELECT stock.*,
                SUM(stock.remaining_quantity) OVER () AS available_quantity,
                COALESCE(
                  SUM(stock.remaining_quantity) OVER (
                    ORDER BY stock.expiry_date, stock.counter_id
                    ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
                  ),
                  0
                ) AS prior_quantity
           FROM locked_stock stock
       ),
       updated_stock AS (
         UPDATE counter_inventory counter
            SET remaining_quantity =
                  counter.remaining_quantity - LEAST(
                    counter.remaining_quantity,
                    GREATEST($4::numeric - allocation.prior_quantity, 0)
                  ),
                status = CASE
                  WHEN counter.remaining_quantity - LEAST(
                    counter.remaining_quantity,
                    GREATEST($4::numeric - allocation.prior_quantity, 0)
                  ) = 0 THEN 'DEPLETED'
                  ELSE 'ACTIVE'
                END
           FROM allocations allocation
          WHERE counter.counter_id = allocation.counter_id
            AND allocation.available_quantity >= $4
            AND allocation.prior_quantity < $4
         RETURNING counter.counter_id AS "counterId",
                   counter.remaining_quantity AS "remainingQuantity",
                   counter.status
       )
       SELECT * FROM updated_stock`,
      [input.branchId, input.itemType, input.itemId, input.quantity],
    );
    if (result.rows.length === 0) {
      const availableResult = await this.database.query(
        `SELECT COALESCE(SUM(counter.remaining_quantity), 0) AS "availableQuantity",
                MAX(batch.item_name_snapshot) AS "itemName",
                MAX(batch.item_unit_snapshot) AS unit
           FROM counter_inventory counter
           JOIN inventory_batch batch ON batch.batch_id = counter.source_batch_id
          WHERE counter.branch_id = $1
            AND counter.item_type = $2
            AND CASE
                  WHEN $2 = 'PRODUCT' THEN counter.product_id = $3
                  ELSE counter.ingredient_id = $3
                END
            AND counter.status = 'ACTIVE'
            AND counter.remaining_quantity > 0
            AND counter.expiry_date >= CURRENT_DATE`,
        [input.branchId, input.itemType, input.itemId],
      );
      const available = Number(availableResult.rows[0]?.availableQuantity ?? 0);
      const itemName = availableResult.rows[0]?.itemName ?? `#${input.itemId}`;
      const unit = availableResult.rows[0]?.unit;
      const unitLabel = unit ? ` ${unit}` : '';
      throw new BadRequestException(
        `Không đủ hàng "${itemName}" tại quầy chi nhánh ${input.branchId}: còn ${available}${unitLabel}, cần ${input.quantity}${unitLabel}.`,
      );
    }
    return result.rows;
  }
}
