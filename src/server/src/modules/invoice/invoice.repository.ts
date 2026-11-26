import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';

const invoiceSelect = `
  SELECT invoice_id AS "invoiceId",
         invoice_code AS "invoiceCode",
         branch_id AS "branchId",
         shift_id AS "shiftId",
         employee_id AS "employeeId",
         customer_id AS "customerId",
         promotion_id AS "promotionId",
         branch_name_snapshot AS "branchNameSnapshot",
         employee_code_snapshot AS "employeeCodeSnapshot",
         employee_name_snapshot AS "employeeNameSnapshot",
         customer_code_snapshot AS "customerCodeSnapshot",
         customer_name_snapshot AS "customerNameSnapshot",
         customer_phone_snapshot AS "customerPhoneSnapshot",
         customer_tier_name_snapshot AS "customerTierNameSnapshot",
         promotion_code_snapshot AS "promotionCodeSnapshot",
         promotion_name_snapshot AS "promotionNameSnapshot",
         applied_discount_source AS "appliedDiscountSource",
         total_amount AS "totalAmount",
         discount_amount AS "discountAmount",
         final_amount AS "finalAmount",
         manual_discount_reason AS "manualDiscountReason",
         payment_method AS "paymentMethod",
         cash_received AS "cashReceived",
         change_amount AS "changeAmount",
         cancel_reason AS "cancelReason",
         cancelled_by_id AS "cancelledById",
         cancelled_by_name_snapshot AS "cancelledByNameSnapshot",
         processing_status AS "processingStatus",
         note,
         created_at AS "createdAt",
         updated_at AS "updatedAt"
    FROM invoice`;

const invoiceInsertFields = [
  ['invoiceCode', 'invoice_code'],
  ['branchId', 'branch_id'],
  ['shiftId', 'shift_id'],
  ['employeeId', 'employee_id'],
  ['customerId', 'customer_id'],
  ['promotionId', 'promotion_id'],
  ['branchNameSnapshot', 'branch_name_snapshot'],
  ['employeeCodeSnapshot', 'employee_code_snapshot'],
  ['employeeNameSnapshot', 'employee_name_snapshot'],
  ['customerCodeSnapshot', 'customer_code_snapshot'],
  ['customerNameSnapshot', 'customer_name_snapshot'],
  ['customerPhoneSnapshot', 'customer_phone_snapshot'],
  ['customerTierNameSnapshot', 'customer_tier_name_snapshot'],
  ['promotionCodeSnapshot', 'promotion_code_snapshot'],
  ['promotionNameSnapshot', 'promotion_name_snapshot'],
  ['appliedDiscountSource', 'applied_discount_source'],
  ['totalAmount', 'total_amount'],
  ['discountAmount', 'discount_amount'],
  ['manualDiscountReason', 'manual_discount_reason'],
  ['paymentMethod', 'payment_method'],
  ['cashReceived', 'cash_received'],
  ['changeAmount', 'change_amount'],
  ['cancelReason', 'cancel_reason'],
  ['cancelledById', 'cancelled_by_id'],
  ['cancelledByNameSnapshot', 'cancelled_by_name_snapshot'],
  ['processingStatus', 'processing_status'],
  ['note', 'note'],
] as const;

@Injectable()
export class InvoiceRepository {
  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

  findAll(branchId?: number) {
    return this.database.query(
      `${invoiceSelect}
       WHERE ($1::int IS NULL OR branch_id = $1)
       ORDER BY invoice_id DESC`,
      [branchId ?? null],
    );
  }

  findTopProducts(query: { fromDate?: string; toDate?: string; branchId?: number }) {
    return this.database.query(
      `SELECT detail.product_id AS "productId",
              detail.product_name AS name,
              SUM(detail.quantity)::int AS sold,
              SUM(detail.subtotal + COALESCE(toppings.total, 0)) AS revenue
         FROM invoice_detail detail
         JOIN invoice ON invoice.invoice_id = detail.invoice_id
         LEFT JOIN LATERAL (
           SELECT SUM(topping.subtotal) AS total
             FROM invoice_detail_topping topping
            WHERE topping.detail_id = detail.detail_id
         ) toppings ON TRUE
        WHERE invoice.processing_status = 'paid'
          AND ($1::date IS NULL OR invoice.created_at::date >= $1)
          AND ($2::date IS NULL OR invoice.created_at::date <= $2)
          AND ($3::int IS NULL OR invoice.branch_id = $3)
        GROUP BY detail.product_id, detail.product_name
        ORDER BY sold DESC, revenue DESC, detail.product_name
        LIMIT 100`,
      [query.fromDate ?? null, query.toDate ?? null, query.branchId ?? null],
    );
  }

  findForShift(shiftId: number, scope?: { branchId: number; employeeId: number }) {
    return this.database.query(
      `${invoiceSelect}
       WHERE shift_id = $1
         AND ($2::int IS NULL OR branch_id = $2)
         AND ($3::int IS NULL OR employee_id = $3)
       ORDER BY invoice_id DESC`,
      [shiftId, scope?.branchId ?? null, scope?.employeeId ?? null],
    );
  }

  async getById(id: number) {
    const result = await this.database.query(
      `${invoiceSelect}
       WHERE invoice_id = $1`,
      [id],
    );
    return requireRow(result.rows, 'Invoice');
  }

  async getByCode(code: string) {
    const result = await this.database.query(
      `${invoiceSelect}
       WHERE invoice_code = $1`,
      [code],
    );
    const invoice = requireRow(result.rows, 'Invoice') as {
      invoiceId: number;
      branchId: number;
      employeeId: number;
    };
    const detailResult = await this.database.query(
      `SELECT detail.detail_id AS "detailId",
              detail.product_id AS "productId",
              detail.product_code AS "productCode",
              detail.product_name AS "productName",
              detail.size_id AS "sizeId",
              detail.size_name AS "sizeName",
              detail.ice_percentage AS "icePercentage",
              detail.sugar_percentage AS "sugarPercentage",
              detail.extra_price AS "extraPrice",
              detail.unit_price AS "unitPrice",
              detail.quantity,
              detail.subtotal,
              COALESCE(
                (
                  SELECT jsonb_agg(
                    jsonb_build_object(
                      'toppingId', topping.topping_id,
                      'toppingName', topping.topping_name_snapshot,
                      'quantity', topping.quantity,
                      'unitPrice', topping.unit_price,
                      'subtotal', topping.subtotal
                    )
                    ORDER BY topping.detail_topping_id
                  )
                  FROM invoice_detail_topping topping
                  WHERE topping.detail_id = detail.detail_id
                ),
                '[]'::jsonb
              ) AS toppings
         FROM invoice_detail detail
        WHERE detail.invoice_id = $1
        ORDER BY detail.detail_id`,
      [invoice.invoiceId],
    );
    return { ...invoice, items: detailResult.rows };
  }

  async create(input: Record<string, unknown>) {
    const fields = invoiceInsertFields.filter(([property]) => input[property] !== undefined);
    if (fields.length === 0) {
      throw new BadRequestException('Invoice requires at least one supported field.');
    }
    const columns = fields.map(([, column]) => column);
    const placeholders = fields.map((_, index) => `$${index + 1}`);
    const result = await this.database.query(
      `INSERT INTO invoice (${columns.join(', ')})
       VALUES (${placeholders.join(', ')})
       RETURNING invoice_id AS "invoiceId",
                 invoice_code AS "invoiceCode",
                 branch_id AS "branchId",
                 shift_id AS "shiftId",
                 employee_id AS "employeeId",
                 customer_id AS "customerId",
                 promotion_id AS "promotionId",
                 branch_name_snapshot AS "branchNameSnapshot",
                 employee_code_snapshot AS "employeeCodeSnapshot",
                 employee_name_snapshot AS "employeeNameSnapshot",
                 customer_code_snapshot AS "customerCodeSnapshot",
                 customer_name_snapshot AS "customerNameSnapshot",
                 customer_phone_snapshot AS "customerPhoneSnapshot",
                 customer_tier_name_snapshot AS "customerTierNameSnapshot",
                 promotion_code_snapshot AS "promotionCodeSnapshot",
                 promotion_name_snapshot AS "promotionNameSnapshot",
                 applied_discount_source AS "appliedDiscountSource",
                 total_amount AS "totalAmount",
                 discount_amount AS "discountAmount",
                 final_amount AS "finalAmount",
                 manual_discount_reason AS "manualDiscountReason",
                 payment_method AS "paymentMethod",
                 cash_received AS "cashReceived",
                 change_amount AS "changeAmount",
                 cancel_reason AS "cancelReason",
                 cancelled_by_id AS "cancelledById",
                 cancelled_by_name_snapshot AS "cancelledByNameSnapshot",
                 processing_status AS "processingStatus",
                 note,
                 created_at AS "createdAt",
                 updated_at AS "updatedAt"`,
      fields.map(([property]) => input[property]),
    );
    return requireRow(result.rows, 'Invoice');
  }

  async update(code: string, input: Record<string, unknown>) {
    const fields = invoiceInsertFields.filter(
      ([property]) => property !== 'invoiceCode' && input[property] !== undefined,
    );
    if (fields.length === 0) {
      return this.getByCode(code);
    }
    const assignments = fields.map(
      ([, column], index) => `${column} = $${index + 1}`,
    );
    const values = fields.map(([property]) => input[property]);
    values.push(code);
    const result = await this.database.query(
      `UPDATE invoice
          SET ${assignments.join(', ')}
        WHERE invoice_code = $${fields.length + 1}
        RETURNING invoice_id AS "invoiceId",
                  invoice_code AS "invoiceCode",
                  branch_id AS "branchId",
                  shift_id AS "shiftId",
                  employee_id AS "employeeId",
                  customer_id AS "customerId",
                  promotion_id AS "promotionId",
                  branch_name_snapshot AS "branchNameSnapshot",
                  employee_code_snapshot AS "employeeCodeSnapshot",
                  employee_name_snapshot AS "employeeNameSnapshot",
                  customer_code_snapshot AS "customerCodeSnapshot",
                  customer_name_snapshot AS "customerNameSnapshot",
                  customer_phone_snapshot AS "customerPhoneSnapshot",
                  customer_tier_name_snapshot AS "customerTierNameSnapshot",
                  promotion_code_snapshot AS "promotionCodeSnapshot",
                  promotion_name_snapshot AS "promotionNameSnapshot",
                  applied_discount_source AS "appliedDiscountSource",
                  total_amount AS "totalAmount",
                  discount_amount AS "discountAmount",
                  final_amount AS "finalAmount",
                  manual_discount_reason AS "manualDiscountReason",
                  payment_method AS "paymentMethod",
                  cash_received AS "cashReceived",
                  change_amount AS "changeAmount",
                  cancel_reason AS "cancelReason",
                  cancelled_by_id AS "cancelledById",
                  cancelled_by_name_snapshot AS "cancelledByNameSnapshot",
                  processing_status AS "processingStatus",
                  note,
                  created_at AS "createdAt",
                  updated_at AS "updatedAt"`,
      values,
    );
    return requireRow(result.rows, 'Invoice');
  }

  async delete(code: string) {
    const result = await this.database.query(
      `DELETE FROM invoice
        WHERE invoice_code = $1
        RETURNING invoice_id AS "invoiceId",
                  invoice_code AS "invoiceCode",
                  branch_id AS "branchId",
                  branch_name_snapshot AS "branchNameSnapshot",
                  total_amount AS "totalAmount",
                  discount_amount AS "discountAmount",
                  final_amount AS "finalAmount",
                  processing_status AS "processingStatus",
                  created_at AS "createdAt"`,
      [code],
    );
    return requireRow(result.rows, 'Invoice');
  }
}
