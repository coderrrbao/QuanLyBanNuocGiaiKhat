import db from "../../config/database.js";
import { Invoice } from "./invoice.entity.js";

export class InvoiceRepository {
    findByCode = async (invoiceCode, client = db) => {
        const query = `
            WITH invoice_target AS (
                SELECT 
                    i.invoice_id,
                    i.invoice_code,
                    i.branch_id,
                    i.terminal_id,
                    i.shift_id,
                    i.employee_id,
                    i.customer_id,
                    i.promotion_id,

                    COALESCE(i.employee_code_snapshot, e.employee_code) AS employee_code,
                    COALESCE(i.employee_name_snapshot, e.full_name) AS employee_name,
                    COALESCE(i.customer_code_snapshot, c.customer_code) AS customer_code,
                    COALESCE(i.customer_name_snapshot, c.full_name) AS customer_name,
                    COALESCE(i.customer_phone_snapshot, c.phone_number) AS customer_phone,
                    i.customer_tier_name_snapshot AS customer_tier_name,
                    COALESCE(i.promotion_code_snapshot, p.promotion_code) AS promotion_code,
                    COALESCE(i.promotion_name_snapshot, p.promotion_name) AS promotion_name,
                    i.branch_name_snapshot AS branch_name,
                    i.branch_tax_code_snapshot AS branch_tax_code,
                    i.applied_discount_source,

                    i.total_amount,
                    i.discount_amount,
                    i.final_amount,
                    i.manual_discount_reason,

                    i.payment_method,
                    i.cash_received,
                    i.change_amount,

                    i.cancel_reason,
                    i.cancelled_by_id,
                    i.processing_status,
                    i.note,
                    i.created_at,
                    i.updated_at,
                    ws.shift_code
                FROM invoice i
                LEFT JOIN employee e ON e.employee_id = i.employee_id
                LEFT JOIN customer c ON c.customer_id = i.customer_id
                LEFT JOIN promotion p ON p.promotion_id = i.promotion_id
                LEFT JOIN work_shift ws ON ws.shift_id = i.shift_id
                WHERE i.invoice_code = $1
            ),
            detail_target AS (
                SELECT 
                    id.invoice_id, 
                    json_agg(
                    i.employee_name_snapshot AS employee_name,
                    i.customer_name_snapshot AS customer_name,
                            'detailId', id.detail_id,
                            'productId', id.product_id,
                            'sizeId', id.size_id,
                            'productCode', COALESCE(id.product_code, pr.product_code),
                            'productName', COALESCE(id.product_name, pr.product_name),
                            'sizeName', COALESCE(id.size_name, ps.size_name, 'Standard'),
                            'extraPrice', COALESCE(id.extra_price, ps.extra_price, 0),
                            'icePercentage', id.ice_percentage,
                            'sugarPercentage', id.sugar_percentage,
                            'unitPrice', id.unit_price,
                            'quantity', id.quantity,
                            'subtotal', id.subtotal,
                            'note', id.note,
                            'createdAt', id.created_at
                        ) ORDER BY id.detail_id ASC
                    ) AS details
                FROM invoice_detail id
                INNER JOIN invoice_target it ON it.invoice_id = id.invoice_id
                LEFT JOIN product pr ON pr.product_id = id.product_id
                LEFT JOIN product_size ps ON ps.size_id = id.size_id
                GROUP BY id.invoice_id
            )
            SELECT jsonb_build_object(
                'invoiceId', it.invoice_id,
                'invoiceCode', it.invoice_code,
                'branchId', it.branch_id,
                'branchName', it.branch_name,
                'branchTaxCode', it.branch_tax_code,
                'terminalId', it.terminal_id,
                'shiftId', it.shift_id,
                'shiftCode', it.shift_code,
                'employeeId', it.employee_id,
                'employeeCode', it.employee_code,
                'employeeName', it.employee_name,
                'customerId', it.customer_id,
                'customerCode', it.customer_code,
                'customerName', it.customer_name,
                'customerPhone', it.customer_phone,
                'customerTierName', it.customer_tier_name,
                'promotionId', it.promotion_id,
                'promotionCode', it.promotion_code,
                'promotionName', it.promotion_name,
                'appliedDiscountSource', it.applied_discount_source,
                'totalAmount', it.total_amount,
                'discountAmount', it.discount_amount,
                'finalAmount', it.final_amount,
                'manualDiscountReason', it.manual_discount_reason,
                'paymentMethod', it.payment_method,
                'cashReceived', it.cash_received,
                'changeAmount', it.change_amount,
                'cancelReason', it.cancel_reason,
                'cancelledById', it.cancelled_by_id,
                'processingStatus', it.processing_status,
                'note', it.note,
                'createdAt', it.created_at,
                'updatedAt', it.updated_at,
                'details', COALESCE(dt.details, '[]'::json)
            ) AS result
            FROM invoice_target it
            LEFT JOIN detail_target dt ON dt.invoice_id = it.invoice_id;
        `;

        const { rows } = await client.query(query, [invoiceCode]);
        return rows.length > 0 ? new Invoice(rows[0].result) : null;
    };

    /**
     * Lấy danh sách hóa đơn theo ca làm việc (Dành cho thu ngân/POS đối soát chốt ca)
     */
    findWithShiftId = async (shiftId, client = db) => {
        const query = `
            SELECT 
                i.invoice_id,
                i.invoice_code,
                i.employee_id,
                i.employee_name_snapshot AS employee_name,
                i.customer_name_snapshot AS customer_name,
                i.shift_id,
                i.created_at,
                i.total_amount,
                i.discount_amount,
                i.final_amount,
                i.payment_method,
                i.processing_status,
                COUNT(id.detail_id)::INT AS total_items
            FROM invoice i
            LEFT JOIN invoice_detail id ON id.invoice_id = i.invoice_id
            WHERE i.shift_id = $1
            GROUP BY i.invoice_id
            ORDER BY i.created_at DESC;
        `;
        const { rows } = await client.query(query, [shiftId]);
        return rows;
    };

    /**
     * Phân trang danh sách hóa đơn có lọc linh hoạt (Dành cho Quản lý)
     * Whitelist các cột an toàn để ngăn chặn SQL Injection
     */
    findWithPagination = async (limit = 10, offset = 0, filter = [], client = db) => {
        const conditions = ["1=1"];
        const params = [];

        const allowedFilters = new Map([
            ["branchId", "branch_id"],
            ["terminalId", "terminal_id"],
            ["shiftId", "shift_id"],
            ["employeeId", "employee_id"],
            ["customerId", "customer_id"],
            ["processingStatus", "processing_status"],
            ["paymentMethod", "payment_method"],
            ["appliedDiscountSource", "applied_discount_source"],
            ["createdAt", "created_at"],
        ]);

        filter.forEach((f) => {
            const columnName = allowedFilters.get(f.filterName);
            if (columnName) {
                params.push(f.filterValue);
                const operator = f.operator === ">=" || f.operator === "<=" ? f.operator : "=";
                conditions.push(`i.${columnName} ${operator} $${params.length}`);
            }
        });

        params.push(limit);
        const limitIndex = params.length;
        params.push(offset);
        const offsetIndex = params.length;

        const dataQuery = `
            SELECT 
                i.invoice_id,
                i.invoice_code,
                i.branch_id,
                i.employee_id,
                i.employee_name_snapshot AS employee_name,
                i.customer_id,
                i.customer_name_snapshot AS customer_name,
                i.customer_phone_snapshot AS customer_phone,
                i.shift_id,
                i.created_at,
                i.total_amount,
                i.discount_amount,
                i.final_amount,
                i.payment_method,
                i.processing_status
            FROM invoice i
            WHERE ${conditions.join(" AND ")}
            ORDER BY i.created_at DESC
            LIMIT $${limitIndex} OFFSET $${offsetIndex};
        `;

        const countQuery = `
            SELECT COUNT(i.invoice_id)::INT AS total 
            FROM invoice i 
            WHERE ${conditions.join(" AND ")};
        `;

        const [dataResult, countResult] = await Promise.all([
            client.query(dataQuery, params),
            client.query(countQuery, params.slice(0, params.length - 2))
        ]);

        return {
            items: dataResult.rows,
            total: countResult.rows[0].total
        };
    };

    /**
     * Tạo mới hóa đơn kèm chi tiết trong cùng 1 Transaction
     * Không chèn invoiceCode và finalAmount vì DB tự tính (STORED)
     */
    insert = async (invoice, client = db) => {
        const insertInvoiceQuery = `
            INSERT INTO invoice (
                branch_id, shift_id, employee_id, customer_id, promotion_id,
                branch_name_snapshot, branch_tax_code_snapshot,
                employee_code_snapshot, employee_name_snapshot,
                customer_code_snapshot, customer_name_snapshot, customer_phone_snapshot, customer_tier_name_snapshot,
                promotion_code_snapshot, promotion_name_snapshot, applied_discount_source,
                total_amount, discount_amount, manual_discount_reason,
                payment_method, cash_received, change_amount,
                processing_status, note
            )
            VALUES (
                $1, $2, $3, $4, $5,
                $6, $7,
                $8, $9,
                $10, $11, $12, $13,
                $14, $15, $16,
                $17, $18, $19,
                $20, $21, $22,
                $23, $24
            )
            RETURNING invoice_id, invoice_code, final_amount, created_at;
        `;

        const { rows } = await client.query(insertInvoiceQuery, [
            invoice.branchId,
            invoice.shiftId || null,
            invoice.employeeId || null,
            invoice.customerId || null,
            invoice.promotionId || null,
            invoice.branchName,
            invoice.branchTaxCode || null,
            invoice.employeeCode || null,
            invoice.employeeName || null,
            invoice.customerCode || null,
            invoice.customerName || null,
            invoice.customerPhone || null,
            invoice.customerTierName || null,
            invoice.promotionCode || null,
            invoice.promotionName || null,
            invoice.appliedDiscountSource || 'NONE',
            Number(invoice.totalAmount || 0),
            Number(invoice.discountAmount || 0),
            invoice.manualDiscountReason || null,
            invoice.paymentMethod || 'CASH',
            Number(invoice.cashReceived || 0),
            Number(invoice.changeAmount || 0),
            invoice.processingStatus || 'paid',
            invoice.note || null
        ]);

        const createdInvoice = rows[0];

        if (invoice.details && invoice.details.length > 0) {
            await this.insertInvoiceDetails(createdInvoice.invoiceId, invoice.details, client);
        }

        return createdInvoice;
    };

    /**
     * Chèn danh sách chi tiết hóa đơn (Batch Insert)
     * Đầy đủ snapshot product và size theo schema DDL
     */
    insertInvoiceDetails = async (invoiceId, details, client = db) => {
        if (!details || details.length === 0) return;

        const placeholders = [];
        const values = [];

        details.forEach((item, i) => {
            const offset = i * 11;
            placeholders.push(`(
                $${offset + 1}, $${offset + 2}, $${offset + 3}, 
                $${offset + 4}, $${offset + 5}, $${offset + 6}, 
                $${offset + 7}, $${offset + 8}, $${offset + 9}, 
                $${offset + 10}, $${offset + 11}
            )`);
            values.push(
                invoiceId,
                item.productId || null,
                item.productCode,
                item.productName,
                item.sizeId || null,
                item.sizeName || 'Standard',
                Number(item.icePercentage ?? 100),
                Number(item.sugarPercentage ?? 100),
                Number(item.extraPrice || 0),
                Number(item.unitPrice || 0),
                Number(item.quantity || 1)
            );
        });

        const query = `
            INSERT INTO invoice_detail (
                invoice_id, product_id, product_code, product_name, 
                size_id, size_name, ice_percentage, sugar_percentage,
                extra_price, unit_price, quantity
            )
            VALUES ${placeholders.join(", ")};
        `;

        const result = await client.query(query, values);
        if (result.rowCount !== details.length) {
            throw new Error("Thêm chi tiết hóa đơn thất bại hoặc thiếu dòng");
        }
    };

    /**
     * Hủy hóa đơn (Ghi rõ lý do và người thực hiện hủy)
     */
    cancelByCode = async (invoiceCode, cancelReason, cancelledById, client = db) => {
        const query = `
            UPDATE invoice 
            SET processing_status = 'cancelled',
                cancel_reason = $2,
                cancelled_by_id = $3,
                updated_at = CURRENT_TIMESTAMP
            WHERE invoice_code = $1 AND processing_status <> 'cancelled'
            RETURNING invoice_id, invoice_code, processing_status, cancel_reason;
        `;
        const { rows } = await client.query(query, [invoiceCode, cancelReason, cancelledById]);
        return rows.length > 0 ? rows[0] : null;
    };

    updateNoteByCode = async (invoiceCode, note, client = db) => {
        const query = `
            UPDATE invoice
            SET note = $2, updated_at = CURRENT_TIMESTAMP
            WHERE invoice_code = $1 AND processing_status <> 'cancelled'
            RETURNING *;
        `;
        const { rows } = await client.query(query, [invoiceCode, note]);
        return rows[0] || null;
    };
}

export default new InvoiceRepository();