import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { TransactionalDatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import { InvoiceOrderWorkflow } from '../order/invoice-order-workflow.js';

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
         inventory_deduction_recorded_at AS "inventoryDeductionRecordedAt",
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
export class Invoice extends InvoiceOrderWorkflow {
  invoice_id!: number;
  invoice_code!: string;
  branch_id!: number;
  shift_id!: number | null;
  employee_id!: number | null;
  customer_id!: number | null;
  promotion_id!: number | null;
  branch_name_snapshot!: string;
  employee_code_snapshot!: string | null;
  employee_name_snapshot!: string | null;
  customer_code_snapshot!: string | null;
  customer_name_snapshot!: string | null;
  customer_phone_snapshot!: string | null;
  customer_tier_name_snapshot!: string | null;
  promotion_code_snapshot!: string | null;
  promotion_name_snapshot!: string | null;
  applied_discount_source!: string | null;
  total_amount!: number | string;
  discount_amount!: number | string;
  final_amount!: number | string;
  manual_discount_reason!: string | null;
  payment_method!: 'CASH' | 'bankTransfer' | 'SPLIT';
  cash_received!: number | string | null;
  change_amount!: number | string | null;
  cancel_reason!: string | null;
  cancelled_by_id!: number | null;
  cancelled_by_name_snapshot!: string | null;
  inventory_deduction_recorded_at!: Date | string | null;
  processing_status!: 'paid' | 'cancelled';
  note!: string | null;
  created_at!: Date | string;
  updated_at!: Date | string;

  constructor(@Inject(DATABASE) database: TransactionalDatabaseClient) {
    super(database);
  }

  async findAll(branchId?: number) {
    const result = await this.database.query(
      `${invoiceSelect}
       WHERE ($1::int IS NULL OR branch_id = $1)
       ORDER BY invoice_id DESC`,
      [branchId ?? null],
    );
    return result.rows;
  }

  async findTopProducts(query: { fromDate?: string; toDate?: string; branchId?: number }) {
    const isDate = (value: string | undefined) =>
      value === undefined || /^\d{4}-\d{2}-\d{2}$/.test(value);
    if (!isDate(query.fromDate) || !isDate(query.toDate)) {
      throw new BadRequestException('fromDate and toDate must use YYYY-MM-DD format.');
    }
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
    const result = await this.database.query(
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
    return result.rows;
  }

  async findForShift(shiftId: number, scope?: { branchId: number; employeeId: number }) {
    const result = await this.database.query(
      `${invoiceSelect}
       WHERE shift_id = $1
         AND ($2::int IS NULL OR branch_id = $2)
         AND ($3::int IS NULL OR employee_id = $3)
       ORDER BY invoice_id DESC`,
      [shiftId, scope?.branchId ?? null, scope?.employeeId ?? null],
    );
    return result.rows;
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

  async findOneForManager(code: string, branchId: number | null) {
    const invoice = await this.getByCode(code);
    if (branchId !== null && invoice.branchId !== branchId) {
      throw new NotFoundException('Invoice not found.');
    }
    return invoice;
  }

  async findOneForEmployee(
    code: string,
    branchId: number | null,
    employeeId: number | null,
  ) {
    const invoice = await this.getByCode(code);
    if (invoice.branchId !== branchId || invoice.employeeId !== employeeId) {
      throw new NotFoundException('Invoice not found.');
    }
    return invoice;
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
    if (String(input.processingStatus ?? '').toLowerCase() === 'cancelled') {
      throw new BadRequestException('Hãy hủy hóa đơn qua chức năng Hủy đơn để hoàn kho tự động.');
    }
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

  async updateForManager(
    code: string,
    input: Record<string, unknown>,
    branchId: number | null,
  ) {
    const invoice = await this.getByCode(code);
    if (branchId !== null && invoice.branchId !== branchId) {
      throw new NotFoundException('Invoice not found.');
    }
    return this.update(code, input);
  }

  cancel(code: string, reason: string, cancelledById: number | null, cancelledByName: string | null) {
    if (!reason.trim()) {
      throw new BadRequestException('Vui lòng cung cấp lý do hủy hóa đơn.');
    }
    return this.database.transaction(async (database) => {
      const invoiceResult = await database.query(
        `${invoiceSelect}
         WHERE invoice_code = $1
         FOR UPDATE`,
        [code],
      );
      const invoice = requireRow(invoiceResult.rows, 'Invoice') as {
        invoiceId: number;
        processingStatus: string;
        inventoryDeductionRecordedAt: string | null;
      };

      if (invoice.processingStatus === 'cancelled') return invoice;
      if (invoice.processingStatus !== 'paid') {
        throw new BadRequestException('Chỉ có thể hủy hóa đơn đang ở trạng thái đã thanh toán.');
      }
      if (!invoice.inventoryDeductionRecordedAt) {
        throw new BadRequestException(
          'Hóa đơn này chưa có dữ liệu lô hàng đã trừ nên không thể tự hoàn kho chính xác. Vui lòng kiểm tra kho thủ công.',
        );
      }

      const deductions = await database.query(
        `SELECT deduction_id AS "deductionId",
                counter_id AS "counterId",
                semi_product_batch_id AS "semiProductBatchId",
                quantity
           FROM invoice_inventory_deduction
          WHERE invoice_id = $1
            AND reversed_at IS NULL
          ORDER BY deduction_id
          FOR UPDATE`,
        [invoice.invoiceId],
      );

      for (const deduction of deductions.rows) {
        const quantity = Number(deduction.quantity);
        let restored;
        if (deduction.counterId !== null) {
          restored = await database.query(
            `UPDATE counter_inventory
                SET remaining_quantity = remaining_quantity + $2,
                    status = CASE WHEN status = 'DEPLETED' THEN 'ACTIVE' ELSE status END
              WHERE counter_id = $1
                AND status <> 'DISPOSED'
              RETURNING counter_id`,
            [deduction.counterId, quantity],
          );
        } else {
          restored = await database.query(
            `UPDATE semi_product_batch
                SET remaining_quantity = remaining_quantity + $2,
                    status = CASE WHEN status = 'DEPLETED' THEN 'ACTIVE' ELSE status END
              WHERE batch_id = $1
                AND status <> 'DISPOSED'
              RETURNING batch_id`,
            [deduction.semiProductBatchId, quantity],
          );
        }
        if (restored.rowCount !== 1) {
          throw new BadRequestException(
            'Không thể hoàn kho vì lô hàng đã bị hủy hoặc không còn tồn tại. Hóa đơn chưa được hủy.',
          );
        }
      }

      if (deductions.rows.length > 0) {
        await database.query(
          `UPDATE invoice_inventory_deduction
              SET reversed_at = CURRENT_TIMESTAMP
            WHERE invoice_id = $1
              AND reversed_at IS NULL`,
          [invoice.invoiceId],
        );
      }

      const result = await database.query(
        `UPDATE invoice
            SET processing_status = 'cancelled',
                cancel_reason = $2,
                cancelled_by_id = $3,
                cancelled_by_name_snapshot = $4
          WHERE invoice_id = $1
          RETURNING invoice_id AS "invoiceId",
                    invoice_code AS "invoiceCode",
                    branch_id AS "branchId",
                    branch_name_snapshot AS "branchNameSnapshot",
                    shift_id AS "shiftId",
                    employee_id AS "employeeId",
                    employee_name_snapshot AS "employeeNameSnapshot",
                    customer_name_snapshot AS "customerNameSnapshot",
                    total_amount AS "totalAmount",
                    discount_amount AS "discountAmount",
                    final_amount AS "finalAmount",
                    payment_method AS "paymentMethod",
                    cash_received AS "cashReceived",
                    change_amount AS "changeAmount",
                    cancel_reason AS "cancelReason",
                    processing_status AS "processingStatus",
                    created_at AS "createdAt",
                    updated_at AS "updatedAt"`,
        [invoice.invoiceId, reason, cancelledById, cancelledByName],
      );
      return requireRow(result.rows, 'Invoice');
    });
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
