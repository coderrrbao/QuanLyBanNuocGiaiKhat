import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { DATABASE } from '../../../database/database.module.js';
import type {
  DatabaseClient,
  TransactionalDatabaseClient,
} from '../../../database/database.types.js';
import { requireRow } from '../../../database/repositories/repository.helpers.js';
import type {
  CreateImportTicketDto,
} from './dto/create-import-ticket.dto.js';
import { InventoryBatch } from '../inventory-batch/inventory-batch.js';

const ticketSelect = `
  SELECT t.ticket_id AS "ticketId",
         t.ticket_code AS "ticketCode",
         t.branch_id AS "branchId",
         b.branch_name AS "branchName",
         t.import_time AS "importTime",
         t.employee_id AS "employeeId",
         t.confirmed_by_id AS "confirmedById",
         t.supplier_id AS "supplierId",
         t.supplier_name_snapshot AS "supplierName",
         t.employee_name_snapshot AS "employeeName",
         t.total_amount AS "totalAmount",
         t.is_opening_stock AS "isOpeningStock",
         t.payment_status AS "paymentStatus",
         t.processing_status AS "processingStatus",
         t.note,
         t.created_at AS "createdAt",
         t.updated_at AS "updatedAt"`;

@Injectable()
export class InventoryImportTicket {
  ticket_id!: number;
  ticket_code!: string;
  branch_id!: number;
  import_time!: Date | string;
  employee_id!: number | null;
  confirmed_by_id!: number | null;
  supplier_id!: number | null;
  shift_id!: number | null;
  supplier_name_snapshot!: string;
  employee_name_snapshot!: string | null;
  total_amount!: number | string;
  is_opening_stock!: boolean;
  payment_status!: 'UNPAID' | 'partiallyPaid' | 'PAID';
  processing_status!: 'draft' | 'pending' | 'completed' | 'cancelled';
  note!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(
    @Inject(DATABASE) private readonly database: TransactionalDatabaseClient,
    private readonly inventoryBatch: InventoryBatch,
  ) {}

  createImportTicket(
    input: CreateImportTicketDto,
    employeeId: number | null,
    employeeName: string | null,
  ) {
    const importDate = input.importTime?.slice(0, 10)
      ?? new Date().toISOString().slice(0, 10);
    const ticketCode = `IMP-${randomUUID()}`;
    const batches = this.inventoryBatch.createBatches(input.batches, importDate);
    return this.insertImportTicket(input, ticketCode, employeeId, employeeName, batches);
  }

  updateImportTicket(
    id: number,
    input: CreateImportTicketDto,
    employeeId: number | null,
  ) {
    const importDate = input.importTime?.slice(0, 10)
      ?? new Date().toISOString().slice(0, 10);
    const batches = this.inventoryBatch.createBatches(input.batches, importDate);
    return this.updateImportTicketWithBatches(id, input, employeeId, batches);
  }

  private async assertSupplierOwnsItems(
    database: DatabaseClient,
    supplierId: number | null | undefined,
    batches: CreateImportTicketDto['batches'],
  ) {
    if (supplierId == null) return;

    const supplierResult = await database.query(
      `SELECT supplier_id
         FROM supplier
        WHERE supplier_id = $1
          AND deleted_at IS NULL
        FOR UPDATE`,
      [supplierId],
    );
    if (!supplierResult.rows[0]) {
      throw new BadRequestException('Nhà cung cấp không tồn tại hoặc đã bị vô hiệu hóa.');
    }

    const itemResult = await database.query(
      `SELECT item_type AS "itemType",
              ingredient_id AS "ingredientId",
              product_id AS "productId"
         FROM supplier_item
        WHERE supplier_id = $1
          AND deleted_at IS NULL
        FOR UPDATE`,
      [supplierId],
    );
    const allowedItems = new Set(itemResult.rows.map(item =>
      `${item.itemType}:${item.itemType === 'INGREDIENT' ? item.ingredientId : item.productId}`,
    ));

    for (const batch of batches) {
      const itemId = batch.itemType === 'INGREDIENT'
        ? batch.ingredientId
        : batch.productId;
      const otherItemId = batch.itemType === 'INGREDIENT'
        ? batch.productId
        : batch.ingredientId;
      if (
        itemId == null
        || otherItemId != null
        || !allowedItems.has(`${batch.itemType}:${itemId}`)
      ) {
        throw new BadRequestException(
          `Mặt hàng ${batch.itemType} #${itemId ?? 'không hợp lệ'} chưa được khai báo cho nhà cung cấp đã chọn.`,
        );
      }
    }
  }

  async findImportTickets(branchId?: number) {
    const result = await this.database.query(
      `${ticketSelect},
       (SELECT COUNT(*)::int
          FROM inventory_batch batch
         WHERE batch.ticket_id = t.ticket_id
           AND batch.deleted_at IS NULL) AS "batchCount"
         FROM inventory_import_ticket t
         JOIN branch b ON b.branch_id = t.branch_id
        WHERE ($1::int IS NULL OR t.branch_id = $1)
        ORDER BY t.import_time DESC, t.ticket_id DESC`,
      [branchId ?? null],
    );
    return result.rows;
  }

  async getImportTicketById(id: number) {
    const result = await this.database.query(
      `SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.import_time AS "importTime",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.supplier_id AS "supplierId",
              ticket.supplier_name_snapshot AS "supplierName",
              ticket.employee_name_snapshot AS "employeeName",
              ticket.total_amount AS "totalAmount",
              ticket.is_opening_stock AS "isOpeningStock",
              ticket.payment_status AS "paymentStatus",
              ticket.processing_status AS "processingStatus",
              ticket.note,
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                (
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'batchId', batch.batch_id,
                      'batchCode', batch.batch_code,
                      'itemType', batch.item_type,
                      'productId', batch.product_id,
                      'ingredientId', batch.ingredient_id,
                      'itemName', batch.item_name_snapshot,
                      'unit', batch.item_unit_snapshot,
                      'quantity', batch.quantity,
                      'remainingQuantity', batch.remaining_quantity,
                      'importDate', batch.import_date,
                      'manufacturedDate', batch.manufactured_date,
                      'expiryDate', batch.expiry_date,
                      'unitCost', batch.unit_cost,
                      'processingStatus', batch.processing_status
                    )
                    ORDER BY batch.batch_id
                  )
                  FROM inventory_batch batch
                  WHERE batch.ticket_id = ticket.ticket_id
                    AND batch.deleted_at IS NULL
                ),
                '[]'::jsonb
              ) AS batches
         FROM inventory_import_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id
        WHERE ticket.ticket_id = $1`,
      [id],
    );
    return requireRow(result.rows, 'Import ticket');
  }

  private async insertImportTicket(
    input: CreateImportTicketDto,
    ticketCode: string,
    employeeId: number | null,
    employeeName: string | null,
    batches: Array<CreateImportTicketDto['batches'][number] & { batchCode: string }>,
  ) {
    const lines = batches.map((batch) => ({
      batchCode: batch.batchCode,
      itemType: batch.itemType,
      ingredientId: batch.ingredientId ?? null,
      productId: batch.productId ?? null,
      quantity: batch.quantity,
      unitCost: batch.unitCost,
      importDate: batch.importDate ?? null,
      manufacturedDate: batch.manufacturedDate ?? null,
      expiryDate: batch.expiryDate,
    }));

    return this.database.transaction(async database => {
      await this.assertSupplierOwnsItems(database, input.supplierId, batches);
      const result = await database.query(
      `WITH input_lines AS (
         SELECT line.value ->> 'batchCode' AS batch_code,
                line.value ->> 'itemType' AS item_type,
                NULLIF(line.value ->> 'productId', '')::int AS product_id,
                NULLIF(line.value ->> 'ingredientId', '')::int AS ingredient_id,
                (line.value ->> 'quantity')::numeric AS quantity,
                (line.value ->> 'unitCost')::numeric AS unit_cost,
                NULLIF(line.value ->> 'importDate', '')::date AS import_date,
                NULLIF(line.value ->> 'manufacturedDate', '')::date AS manufactured_date,
                (line.value ->> 'expiryDate')::date AS expiry_date
           FROM jsonb_array_elements($9::jsonb) AS line(value)
       ),
       resolved_lines AS (
         SELECT line.*,
                CASE
                  WHEN line.item_type = 'INGREDIENT'
                   AND line.product_id IS NULL
                   AND line.ingredient_id IS NOT NULL
                   AND ingredient.ingredient_id IS NOT NULL
                  THEN ingredient.ingredient_name
                  WHEN line.item_type = 'PRODUCT'
                   AND line.ingredient_id IS NULL
                   AND line.product_id IS NOT NULL
                   AND product.product_id IS NOT NULL
                  THEN product.product_name
                END AS item_name_snapshot,
                CASE
                  WHEN line.item_type = 'INGREDIENT'
                   AND line.product_id IS NULL
                   AND line.ingredient_id IS NOT NULL
                   AND ingredient.ingredient_id IS NOT NULL
                  THEN ingredient.unit
                  WHEN line.item_type = 'PRODUCT'
                   AND line.ingredient_id IS NULL
                   AND line.product_id IS NOT NULL
                   AND product.product_id IS NOT NULL
                  THEN product.unit
                END AS item_unit_snapshot
           FROM input_lines line
           LEFT JOIN ingredient
             ON line.item_type = 'INGREDIENT'
            AND ingredient.ingredient_id = line.ingredient_id
            AND ingredient.deleted_at IS NULL
           LEFT JOIN product
             ON line.item_type = 'PRODUCT'
            AND product.product_id = line.product_id
            AND product.deleted_at IS NULL
            AND product.processing_status = 'active'
       ),
       line_summary AS (
         SELECT COUNT(*) AS line_count,
                COUNT(*) FILTER (
                  WHERE item_name_snapshot IS NOT NULL
                    AND item_unit_snapshot IS NOT NULL
                    AND quantity > 0
                    AND unit_cost >= 0
                ) AS valid_line_count,
                ROUND(COALESCE(SUM(quantity * unit_cost), 0), 2) AS subtotal
           FROM resolved_lines
       ),
       eligible_context AS (
         SELECT branch.branch_id,
                supplier.supplier_id,
                supplier.supplier_name,
                employee.employee_id,
                employee.full_name,
                summary.subtotal
           FROM branch
           LEFT JOIN supplier
             ON supplier.supplier_id = $6
            AND supplier.deleted_at IS NULL
           LEFT JOIN employee
             ON employee.employee_id = $4
            AND employee.deleted_at IS NULL
          CROSS JOIN line_summary summary
          WHERE branch.branch_id = $2
            AND branch.deleted_at IS NULL
            AND branch.is_active = TRUE
            AND ($6::int IS NULL OR supplier.supplier_id IS NOT NULL)
            AND summary.line_count > 0
            AND summary.line_count = summary.valid_line_count
       ),
       inserted_ticket AS (
         INSERT INTO inventory_import_ticket (
           ticket_code, branch_id, import_time, employee_id, confirmed_by_id,
           supplier_id, supplier_name_snapshot, employee_name_snapshot,
           total_amount, is_opening_stock, processing_status, note
         )
         SELECT $1,
                context.branch_id,
                COALESCE($3::timestamptz, CURRENT_TIMESTAMP),
                context.employee_id,
                context.employee_id,
                context.supplier_id,
                COALESCE(context.supplier_name, NULLIF($7::text, ''), 'NCC Tự do'),
                COALESCE(context.full_name, NULLIF($5::text, '')),
                context.subtotal,
                FALSE,
                'completed',
                NULLIF($8::text, '')
           FROM eligible_context context
         RETURNING ticket_id, ticket_code, branch_id, import_time,
                   employee_id, confirmed_by_id, supplier_id,
                   supplier_name_snapshot, employee_name_snapshot,
                   total_amount, is_opening_stock,
                   payment_status, processing_status, note, created_at, updated_at
       ),
       inserted_batches AS (
         INSERT INTO inventory_batch (
           batch_code, branch_id, ticket_id, item_type, product_id,
           ingredient_id, item_name_snapshot, item_unit_snapshot, quantity,
           remaining_quantity, import_date, manufactured_date, expiry_date,
           unit_cost, processing_status
         )
         SELECT line.batch_code,
                ticket.branch_id,
                ticket.ticket_id,
                line.item_type,
                line.product_id,
                line.ingredient_id,
                line.item_name_snapshot,
                line.item_unit_snapshot,
                line.quantity,
                line.quantity,
                COALESCE(line.import_date, ticket.import_time::date),
                line.manufactured_date,
                line.expiry_date,
                line.unit_cost,
                'active'
           FROM resolved_lines line
           CROSS JOIN inserted_ticket ticket
         RETURNING batch_id, batch_code, branch_id, ticket_id,
                   item_type, product_id,
                   ingredient_id, item_name_snapshot, item_unit_snapshot,
                   quantity, remaining_quantity, import_date, manufactured_date,
                   expiry_date, unit_cost, processing_status
       )
       SELECT ticket.ticket_id AS "ticketId",
              ticket.ticket_code AS "ticketCode",
              ticket.branch_id AS "branchId",
              branch.branch_name AS "branchName",
              ticket.import_time AS "importTime",
              ticket.employee_id AS "employeeId",
              ticket.confirmed_by_id AS "confirmedById",
              ticket.supplier_id AS "supplierId",
              ticket.supplier_name_snapshot AS "supplierName",
              ticket.employee_name_snapshot AS "employeeName",
              ticket.total_amount AS "totalAmount",
              ticket.is_opening_stock AS "isOpeningStock",
              ticket.payment_status AS "paymentStatus",
              ticket.processing_status AS "processingStatus",
              ticket.note,
              ticket.created_at AS "createdAt",
              ticket.updated_at AS "updatedAt",
              COALESCE(
                (
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'batchId', batch.batch_id,
                      'batchCode', batch.batch_code,
                      'branchId', batch.branch_id,
                      'ticketId', batch.ticket_id,
                      'itemType', batch.item_type,
                      'productId', batch.product_id,
                      'ingredientId', batch.ingredient_id,
                      'itemName', batch.item_name_snapshot,
                      'unit', batch.item_unit_snapshot,
                      'quantity', batch.quantity,
                      'remainingQuantity', batch.remaining_quantity,
                      'importDate', batch.import_date,
                      'manufacturedDate', batch.manufactured_date,
                      'expiryDate', batch.expiry_date,
                      'unitCost', batch.unit_cost,
                      'processingStatus', batch.processing_status
                    )
                    ORDER BY batch.batch_id
                  )
                  FROM inserted_batches batch
                  WHERE batch.ticket_id = ticket.ticket_id
                ),
                '[]'::jsonb
              ) AS batches
         FROM inserted_ticket ticket
         JOIN branch ON branch.branch_id = ticket.branch_id`,
      [
        ticketCode,
        input.branchId,
        input.importTime ?? null,
        employeeId,
        employeeName,
        input.supplierId ?? null,
        input.supplierName ?? null,
        input.note ?? null,
        JSON.stringify(lines),
        ],
      );

      const created = result.rows[0];
      if (!created) {
        throw new BadRequestException(
          'Không thể tạo phiếu nhập: chi nhánh, nhà cung cấp hoặc một mặt hàng không còn khả dụng.',
        );
      }
      return created;
    });
  }

  private async updateImportTicketWithBatches(
    id: number,
    input: CreateImportTicketDto,
    employeeId: number | null,
    batches: Array<CreateImportTicketDto['batches'][number] & { batchCode: string }>,
  ) {
    await this.database.transaction(async database => {
      const ticketResult = await database.query(
        `SELECT branch_id AS "branchId",
                import_time AS "importTime",
                processing_status AS "processingStatus"
           FROM inventory_import_ticket
          WHERE ticket_id = $1
          FOR UPDATE`,
        [id],
      );
      const ticket = ticketResult.rows[0];
      if (!ticket) throw new NotFoundException('Import ticket not found');
      if (ticket.processingStatus !== 'completed') {
        throw new BadRequestException('Chỉ có thể chỉnh sửa phiếu nhập đã hoàn tất.');
      }
      if (Number(ticket.branchId) !== input.branchId) {
        throw new BadRequestException('Không thể đổi chi nhánh của phiếu nhập.');
      }
      await this.assertSupplierOwnsItems(database, input.supplierId, batches);

      const existingResult = await database.query(
        `SELECT batch_id AS "batchId",
                quantity,
                remaining_quantity AS "remainingQuantity"
           FROM inventory_batch
          WHERE ticket_id = $1
            AND deleted_at IS NULL
          ORDER BY batch_id
          FOR UPDATE`,
        [id],
      );
      const existingIds = new Set(
        existingResult.rows.map(row => Number(row.batchId)),
      );
      const requestedIds = batches
        .map(batch => batch.batchId)
        .filter((batchId): batchId is number => batchId !== undefined);
      if (
        new Set(requestedIds).size !== requestedIds.length
        || requestedIds.some(batchId => !existingIds.has(batchId))
      ) {
        throw new BadRequestException('Một hoặc nhiều lô không thuộc phiếu nhập này.');
      }

      const oldIds = [...existingIds];
      if (oldIds.length === 0) {
        throw new BadRequestException('Phiếu nhập không có lô hàng để cập nhật.');
      }
      const referencesResult = await database.query(
        `SELECT batch.batch_id AS "batchId"
           FROM inventory_batch batch
          WHERE batch.batch_id = ANY($1::int[])
            AND (
              batch.remaining_quantity <> batch.quantity
              OR EXISTS (
                SELECT 1 FROM inventory_transfer_detail detail
                 WHERE detail.batch_id = batch.batch_id
              )
              OR EXISTS (
                SELECT 1 FROM inventory_disposal_detail detail
                 WHERE detail.batch_id = batch.batch_id
              )
              OR EXISTS (
                SELECT 1 FROM inventory_audit_detail detail
                 WHERE detail.batch_id = batch.batch_id
              )
              OR EXISTS (
                SELECT 1 FROM counter_inventory counter
                 WHERE counter.source_batch_id = batch.batch_id
              )
            )`,
        [oldIds],
      );
      if (
        existingResult.rows.some(
          row => Number(row.remainingQuantity) !== Number(row.quantity),
        )
        || referencesResult.rows.length > 0
      ) {
        throw new BadRequestException(
          'Không thể sửa phiếu nhập vì một hoặc nhiều lô đã được sử dụng hoặc tham chiếu.',
        );
      }

      let supplierName = input.supplierName?.trim() || 'NCC Tự do';
      if (input.supplierId != null) {
        const supplierResult = await database.query(
          `SELECT supplier_name AS "supplierName"
             FROM supplier
            WHERE supplier_id = $1 AND deleted_at IS NULL`,
          [input.supplierId],
        );
        if (!supplierResult.rows[0]) {
          throw new BadRequestException('Nhà cung cấp không còn khả dụng.');
        }
        supplierName = String(supplierResult.rows[0].supplierName);
      }

      const importDate = input.importTime?.slice(0, 10)
        ?? new Date(String(ticket.importTime)).toISOString().slice(0, 10);
      const retainedIds = new Set(requestedIds);
      for (const batch of batches) {
        const itemResult = batch.itemType === 'INGREDIENT'
          ? await database.query(
            `SELECT ingredient_name AS "itemName", unit
               FROM ingredient
              WHERE ingredient_id = $1 AND deleted_at IS NULL`,
            [batch.ingredientId],
          )
          : await database.query(
            `SELECT product_name AS "itemName", unit
               FROM product
              WHERE product_id = $1
                AND deleted_at IS NULL
                AND processing_status = 'active'`,
            [batch.productId],
          );
        const item = itemResult.rows[0];
        if (!item) {
          throw new BadRequestException('Một mặt hàng không còn khả dụng.');
        }

        const importDateForBatch = batch.importDate ?? importDate;
        const values = [
          batch.itemType,
          batch.productId ?? null,
          batch.ingredientId ?? null,
          item.itemName,
          item.unit,
          batch.quantity,
          importDateForBatch,
          batch.manufacturedDate ?? null,
          batch.expiryDate,
          batch.unitCost,
        ];
        if (batch.batchId !== undefined) {
          const updateResult = await database.query(
            `UPDATE inventory_batch
                SET item_type = $1,
                    product_id = $2,
                    ingredient_id = $3,
                    item_name_snapshot = $4,
                    item_unit_snapshot = $5,
                    quantity = $6,
                    remaining_quantity = $6,
                    import_date = $7,
                    manufactured_date = $8,
                    expiry_date = $9,
                    unit_cost = $10,
                    processing_status = CASE
                      WHEN $9::date < CURRENT_DATE THEN 'expired'
                      ELSE 'active'
                    END
              WHERE batch_id = $11
                AND ticket_id = $12
                AND deleted_at IS NULL`,
            [...values, batch.batchId, id],
          );
          if (updateResult.rowCount !== 1) {
            throw new BadRequestException('Không thể cập nhật lô hàng.');
          }
        } else {
          await database.query(
            `INSERT INTO inventory_batch (
               batch_code, branch_id, ticket_id, item_type, product_id,
               ingredient_id, item_name_snapshot, item_unit_snapshot,
               quantity, remaining_quantity, import_date, manufactured_date,
               expiry_date, unit_cost, processing_status
             )
             VALUES (
               $1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, $11, $12, $13,
               CASE WHEN $12::date < CURRENT_DATE THEN 'expired' ELSE 'active' END
             )`,
            [
              batch.batchCode,
              input.branchId,
              id,
              batch.itemType,
              batch.productId ?? null,
              batch.ingredientId ?? null,
              item.itemName,
              item.unit,
              batch.quantity,
              importDateForBatch,
              batch.manufacturedDate ?? null,
              batch.expiryDate,
              batch.unitCost,
            ],
          );
        }
      }

      const removedIds = oldIds.filter(batchId => !retainedIds.has(batchId));
      if (removedIds.length > 0) {
        await database.query(
          `UPDATE inventory_batch
              SET deleted_at = CURRENT_TIMESTAMP
            WHERE batch_id = ANY($1::int[])
              AND ticket_id = $2
              AND deleted_at IS NULL`,
          [removedIds, id],
        );
      }

      await database.query(
        `UPDATE inventory_import_ticket
            SET import_time = COALESCE($2::timestamptz, import_time),
                supplier_id = $3,
                supplier_name_snapshot = $4,
                total_amount = (
                  SELECT ROUND(COALESCE(SUM(
                    (line.value ->> 'quantity')::numeric
                    * (line.value ->> 'unitCost')::numeric
                  ), 0), 2)
                    FROM jsonb_array_elements($5::jsonb) AS line(value)
                ),
                confirmed_by_id = $6,
                note = NULLIF($7::text, ''),
                updated_at = CURRENT_TIMESTAMP
          WHERE ticket_id = $1
            AND processing_status = 'completed'`,
        [
          id,
          input.importTime ?? null,
          input.supplierId ?? null,
          supplierName,
          JSON.stringify(batches),
          employeeId,
          input.note ?? null,
        ],
      );
    });
    return this.getImportTicketById(id);
  }

  async cancelImportTicket(id: number) {
    const result = await this.database.query(
      `WITH target_ticket AS MATERIALIZED (
         SELECT ticket.ticket_id
           FROM inventory_import_ticket ticket
          WHERE ticket.ticket_id = $1
            AND ticket.processing_status = 'completed'
          FOR UPDATE
       ),
       locked_batches AS MATERIALIZED (
         SELECT batch.batch_id, batch.quantity, batch.remaining_quantity
           FROM target_ticket ticket
           JOIN inventory_batch batch
             ON batch.ticket_id = ticket.ticket_id
            AND batch.deleted_at IS NULL
          ORDER BY batch.batch_id
          FOR UPDATE OF batch
       ),
       batch_summary AS (
         SELECT COUNT(*) AS batch_count,
                COUNT(*) FILTER (
                  WHERE batch.remaining_quantity = batch.quantity
                    AND NOT EXISTS (
                      SELECT 1 FROM inventory_transfer_detail detail
                       WHERE detail.batch_id = batch.batch_id
                    )
                    AND NOT EXISTS (
                      SELECT 1 FROM inventory_disposal_detail detail
                       WHERE detail.batch_id = batch.batch_id
                    )
                    AND NOT EXISTS (
                      SELECT 1 FROM inventory_audit_detail detail
                       WHERE detail.batch_id = batch.batch_id
                    )
                    AND NOT EXISTS (
                      SELECT 1 FROM counter_inventory counter
                       WHERE counter.source_batch_id = batch.batch_id
                    )
                ) AS safe_batch_count
           FROM locked_batches batch
       ),
       eligible_ticket AS (
         SELECT ticket.ticket_id
           FROM target_ticket ticket
           CROSS JOIN batch_summary summary
          WHERE summary.batch_count > 0
            AND summary.batch_count = summary.safe_batch_count
       ),
       deleted_batches AS (
         UPDATE inventory_batch batch
            SET deleted_at = CURRENT_TIMESTAMP
           FROM locked_batches locked
           JOIN eligible_ticket ticket ON TRUE
          WHERE batch.batch_id = locked.batch_id
         RETURNING batch.batch_id
       ),
       cancelled_ticket AS (
         UPDATE inventory_import_ticket ticket
            SET processing_status = 'cancelled',
                updated_at = CURRENT_TIMESTAMP
           FROM eligible_ticket eligible
          WHERE ticket.ticket_id = eligible.ticket_id
            AND (SELECT COUNT(*) FROM deleted_batches) =
                (SELECT safe_batch_count FROM batch_summary)
         RETURNING ticket.ticket_id AS "ticketId"
       )
       SELECT "ticketId" FROM cancelled_ticket`,
      [id],
    );
    if (!result.rows[0]) {
      throw new BadRequestException(
        'Không thể hủy phiếu nhập: phiếu không hợp lệ hoặc có lô đã được sử dụng.',
      );
    }
    return this.getImportTicketById(id);
  }
}
