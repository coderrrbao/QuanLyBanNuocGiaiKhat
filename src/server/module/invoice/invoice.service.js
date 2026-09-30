import { InvoiceRepository } from './invoice.repositorty.js';
import { Invoice, InvoiceDetail } from './invoice.entity.js';
import { AppError } from '../../common/error/AppError.js';
import db from '../../config/database.js';

export class InvoiceService {
    #invoiceRepo;

    constructor(invoiceRepo = new InvoiceRepository()) {
        this.#invoiceRepo = invoiceRepo;
    }

    /**
     * 1. Lấy chi tiết 1 hóa đơn theo mã
     */
    getByCode = async (invoiceCode) => {
        const rawData = await this.#invoiceRepo.findByCode(invoiceCode);
        if (!rawData) {
            throw new AppError(`Không tìm thấy hóa đơn với mã: ${invoiceCode}`, 404, 'invoiceNotFound');
        }
        return rawData;
    };

    /**
     * 2. Lấy danh sách hóa đơn theo ca làm việc (Dành cho màn hình POS)
     */
    getInvoicesByShift = async (shiftId) => {
        const rows = await this.#invoiceRepo.findWithShiftId(Number(shiftId));
        return rows.map(row => ({
            invoiceCode: row.invoiceCode,
            employeeName: row.employeeName,
            customerName: row.customerName || 'Khách vãng lai',
            createdAt: row.createdAt,
            totalAmount: Number(row.totalAmount),
            discountAmount: Number(row.discountAmount),
            finalAmount: Number(row.totalAmount) - Number(row.discountAmount),
            processingStatus: row.processingStatus,
            totalItems: Number(row.totalItems || 0)
        }));
    };

    /**
     * 3. Lấy tất cả hóa đơn kèm phân trang và lọc linh hoạt (Dành cho Quản lý)
     */
    getAllInvoices = async ({ page = 1, limit = 20, fromDate, toDate, employeeId, shiftId, status } = {}) => {
        const pageNumber = Math.max(1, Number(page));
        const limitNumber = Math.max(1, Number(limit));
        const offset = (pageNumber - 1) * limitNumber;
        const filter = [];

        if (employeeId) filter.push({ filterName: "employeeId", filterValue: Number(employeeId) });
        if (shiftId) filter.push({ filterName: "shiftId", filterValue: Number(shiftId) });
        if (status) filter.push({ filterName: "processingStatus", filterValue: status });
        if (fromDate) filter.push({ filterName: "createdAt", operator: ">=", filterValue: fromDate });
        if (toDate) filter.push({ filterName: "createdAt", operator: "<=", filterValue: toDate });

        const { items, total } = await this.#invoiceRepo.findWithPagination(limitNumber, offset, filter);

        return {
            data: items.map(item => ({
                invoiceCode: item.invoiceCode,
                employeeName: item.employeeName,
                customerName: item.customerName || 'Khách vãng lai',
                customerPhone: item.customerPhone || null,
                createdAt: item.createdAt,
                totalAmount: Number(item.totalAmount),
                discountAmount: Number(item.discountAmount),
                finalAmount: Math.max(0, Number(item.totalAmount) - Number(item.discountAmount)),
                processingStatus: item.processingStatus
            })),
            pagination: {
                page: pageNumber,
                limit: limitNumber,
                totalRecords: total,
                totalPages: Math.ceil(total / limitNumber) || 1
            }
        };
    };

    /**
     * 4. Tạo mới hóa đơn bán hàng (Có Snapshot & Transaction an toàn)
     */
    createInvoice = async (invoicePayload, currentUser) => {
        const {
            customerCode,
            promotionCode,
            shiftId,
            discountAmount = 0,
            details = []
        } = invoicePayload;

        if (!details || details.length === 0) {
            throw new AppError('Hóa đơn phải có ít nhất 1 món', 400, 'emptyInvoice');
        }

        const client = await db.getClient();

        try {
            await client.query('BEGIN');

            const branchId = Number(currentUser.branchId ?? invoicePayload.branchId);
            if (!Number.isInteger(branchId) || branchId <= 0) {
                throw new AppError('Cần chọn chi nhánh hợp lệ để tạo hóa đơn.', 400, 'invalidInvoiceBranch');
            }
            if (currentUser.branchId && Number(currentUser.branchId) !== branchId) {
                throw new AppError('Bạn không có quyền tạo hóa đơn cho chi nhánh khác.', 403, 'invoiceBranchForbidden');
            }

            const { rows: branchRows } = await client.query(
                'SELECT branch_id, branch_name, tax_code FROM branch WHERE branch_id = $1 AND is_active = TRUE AND deleted_at IS NULL',
                [branchId]
            );
            if (branchRows.length === 0) {
                throw new AppError('Không tìm thấy chi nhánh đang hoạt động.', 404, 'invoiceBranchNotFound');
            }
            const branch = branchRows[0];

            // A. Snapshot thông tin Nhân viên
            const employeeId = currentUser.employeeId;
            const employeeCode = currentUser.employeeCode || null;
            const employeeName = currentUser.fullName || 'Nhân viên';

            // B. Snapshot thông tin Khách hàng (nếu có)
            let customerId = null;
            let customerName = null;
            let customerPhone = null;
            let customerTierName = null;

            if (customerCode) {
                const { rows: custRows } = await client.query(
                    `SELECT c.customer_id, c.customer_code, c.full_name, c.phone_number, t.tier_name
                     FROM customer c
                     LEFT JOIN membership_tier t ON t.tier_id = c.tier_id
                     WHERE c.customer_code = $1 AND c.deleted_at IS NULL`,
                    [customerCode]
                );
                if (custRows.length > 0) {
                    customerId = custRows[0].customerId;
                    customerName = custRows[0].fullName;
                    customerPhone = custRows[0].phoneNumber;
                    customerTierName = custRows[0].tierName;
                }
            }

            // C. Snapshot thông tin Khuyến mãi (nếu có)
            let promotionId = null;
            let promotionName = null;

            if (promotionCode) {
                const { rows: promoRows } = await client.query(
                    'SELECT promotion_id, promotion_code, promotion_name FROM promotion WHERE promotion_code = $1 AND deleted_at IS NULL',
                    [promotionCode]
                );
                if (promoRows.length > 0) {
                    promotionId = promoRows[0].promotionId;
                    promotionName = promoRows[0].promotionName;
                }
            }

            // D. Query thông tin sản phẩm và tính toán giá
            const productCodes = [...new Set(details.map(d => d.productCode))];
            const { rows: prodRows } = await client.query(
                `SELECT p.product_id, p.product_code, p.product_name,
                        COALESCE(bpp.custom_price, p.price) AS price
                 FROM product p
                 LEFT JOIN branch_product_price bpp ON bpp.product_id = p.product_id AND bpp.branch_id = $2
                 WHERE p.product_code = ANY($1) AND p.deleted_at IS NULL`,
                [productCodes, branchId]
            );

            const productMap = new Map(prodRows.map(p => [p.productCode, p]));

            let totalAmount = 0;
            const detailEntities = [];

            for (const item of details) {
                const currentProduct = productMap.get(item.productCode);
                if (!currentProduct) {
                    throw new AppError(`Sản phẩm với mã '${item.productCode}' không tồn tại hoặc đã ngừng bán`, 400, 'productUnavailable');
                }

                let sizeId = null;
                let sizeName = 'Tiêu chuẩn';
                let extraPrice = 0;
                const icePercentage = Number(item.icePercentage ?? 100);
                const sugarPercentage = Number(item.sugarPercentage ?? 100);
                if (![0, 30, 50, 70, 100, 120].includes(icePercentage)
                    || ![0, 30, 50, 70, 100].includes(sugarPercentage)) {
                    throw new AppError('Tỷ lệ đá hoặc đường không hợp lệ.', 400, 'invalidInvoiceDetail');
                }

                if (item.sizeCode) {
                    const { rows: sizeRows } = await client.query(
                        'SELECT size_id, size_name, extra_price FROM product_size WHERE size_code = $1 AND product_id = $2 AND deleted_at IS NULL',
                        [item.sizeCode, currentProduct.productId]
                    );
                    if (sizeRows.length > 0) {
                        sizeId = sizeRows[0].sizeId;
                        sizeName = sizeRows[0].sizeName;
                        extraPrice = Number(sizeRows[0].extraPrice);
                    }
                }

                const unitPrice = Number(currentProduct.price);
                const quantity = Math.max(1, Number(item.quantity) || 1);
                totalAmount += (unitPrice + extraPrice) * quantity;

                // Chuẩn bị Entity chi tiết có đầy đủ snapshot
                detailEntities.push(new InvoiceDetail({
                    productId: currentProduct.productId,
                    productCode: currentProduct.productCode,
                    productName: currentProduct.productName,
                    sizeId: sizeId,
                    sizeName: sizeName,
                    extraPrice: extraPrice,
                    icePercentage,
                    sugarPercentage,
                    quantity: quantity,
                    unitPrice: unitPrice
                }));
            }

            const discountValue = Number(discountAmount);
            if (!Number.isFinite(discountValue) || discountValue < 0 || discountValue > totalAmount) {
                throw new AppError('Giảm giá phải nằm trong khoảng từ 0 đến tổng tiền.', 400, 'invalidInvoiceDiscount');
            }

            // E. Sinh mã hóa đơn: HD + YYYYMMDD + Random chuỗi 4 ký tự
            const todayStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
            const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
            const generatedInvoiceCode = `HD${todayStr}_${randomSuffix}`;

            // F. Tạo Entity Invoice với toàn bộ Snapshot
            const invoiceEntity = new Invoice({
                invoiceCode: generatedInvoiceCode,
                branchId,
                branchName: branch.branchName,
                branchTaxCode: branch.taxCode,
                employeeId: employeeId,
                customerId: customerId,
                promotionId: promotionId,
                shiftId: shiftId || currentUser.currentShiftId || null,

                // Snapshot các đối tượng
                employeeCode: employeeCode,
                employeeName: employeeName,
                customerCode: customerCode || null,
                customerName: customerName,
                customerPhone: customerPhone,
                customerTierName: customerTierName ?? null,
                promotionCode: promotionCode || null,
                promotionName: promotionName,

                totalAmount: totalAmount,
                discountAmount: discountValue,
                processingStatus: 'paid'
            });

            invoiceEntity.details = detailEntities;

            // G. Ghi xuống Database
            await this.#invoiceRepo.insert(invoiceEntity, client);

            await client.query('COMMIT');

            return {
                invoiceCode: generatedInvoiceCode,
                totalAmount: totalAmount,
                discountAmount: Number(discountAmount),
                finalAmount: Math.max(0, totalAmount - Number(discountAmount))
            };
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    };

    /**
     * 5. Hủy hóa đơn (Chuyển processingStatus sang 'cancelled')
     */
    cancelInvoice = async (invoiceCode, cancelReason = null, cancelledById = null) => {
        const existingData = await this.#invoiceRepo.findByCode(invoiceCode);
        if (!existingData) {
            throw new AppError(`Không tìm thấy hóa đơn: ${invoiceCode}`, 404, 'invoiceNotFound');
        }

        if (existingData.processingStatus === 'cancelled') {
            throw new AppError(`Hóa đơn ${invoiceCode} đã được hủy trước đó`, 400, 'invoiceAlreadyCancelled');
        }

        const cancelled = await this.#invoiceRepo.cancelByCode(invoiceCode, cancelReason, cancelledById);
        if (!cancelled) {
            throw new AppError(`Hóa đơn ${invoiceCode} đã được hủy trước đó`, 400, 'invoiceAlreadyCancelled');
        }
        return true;
    };

    updateInvoice = async (invoiceCode, updateData = {}) => {
        if (Object.keys(updateData).some((key) => key !== 'note') || !Object.hasOwn(updateData, 'note')) {
            throw new AppError('Chỉ cho phép cập nhật ghi chú hóa đơn.', 400, 'invalidInvoiceUpdate');
        }
        if (updateData.note !== null && typeof updateData.note !== 'string') {
            throw new AppError('Ghi chú hóa đơn phải là chuỗi hoặc null.', 400, 'invalidInvoiceNote');
        }

        const updated = await this.#invoiceRepo.updateNoteByCode(invoiceCode, updateData.note);
        if (!updated) {
            const existing = await this.#invoiceRepo.findByCode(invoiceCode);
            if (!existing) {
                throw new AppError(`Không tìm thấy hóa đơn: ${invoiceCode}`, 404, 'invoiceNotFound');
            }
            throw new AppError('Không thể cập nhật ghi chú của hóa đơn đã hủy.', 400, 'invoiceAlreadyCancelled');
        }
        return new Invoice(updated);
    };
}