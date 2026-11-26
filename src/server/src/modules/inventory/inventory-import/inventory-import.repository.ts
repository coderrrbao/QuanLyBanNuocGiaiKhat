import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../../database/database.module.js';
import type { DatabaseClient } from '../../../database/database.types.js';
import { requireRow } from '../../../database/repositories/repository.helpers.js';
import type {
  CreateImportTicketDto,
} from './dto/create-import-ticket.dto.js';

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
         t.payment_status AS "paymentStatus",
         t.processing_status AS "processingStatus",
         t.note,
         t.created_at AS "createdAt",
         t.updated_at AS "updatedAt"`;

@Injectable()
export class InventoryImportRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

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

  async createImportTicket(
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

    const result = await this.database.query(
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
           total_amount, processing_status, note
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
                'completed',
                NULLIF($8::text, '')
           FROM eligible_context context
         RETURNING ticket_id, ticket_code, branch_id, import_time,
                   employee_id, confirmed_by_id, supplier_id,
                   supplier_name_snapshot, employee_name_snapshot,
                   total_amount,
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
  }
}
