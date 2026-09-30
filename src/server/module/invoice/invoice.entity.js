export class Invoice {
    constructor(data = {}) {
        this.invoiceId = data.invoiceId || null;
        this.invoiceCode = data.invoiceCode || null;


        this.branchId = data.branchId;
        this.branchName = data.branchName || null;
        this.branchTaxCode = data.branchTaxCode || null;
        this.terminalId = data.terminalId || null;
        this.shiftId = data.shiftId || null;
        this.employeeId = data.employeeId || null;
        this.customerId = data.customerId || null;
        this.promotionId = data.promotionId || null;


        this.employeeCode = data.employeeCode || null;
        this.employeeName = data.employeeName || null;
        this.customerCode = data.customerCode || null;
        this.customerName = data.customerName || null;
        this.customerPhone = data.customerPhone || null;
        this.customerTierName = data.customerTierName || null;
        this.promotionCode = data.promotionCode || null;
        this.promotionName = data.promotionName || null;

        // Nguồn chiết khấu
        this.appliedDiscountSource = data.appliedDiscountSource || 'NONE';

        // Tiền tệ & Giá trị thanh toán
        this.totalAmount = Number(data.totalAmount || 0);
        this.discountAmount = Number(data.discountAmount || 0);
        // Khớp hoàn toàn với STORED column: totalAmount - discountAmount
        this.finalAmount = Number(
            data.finalAmount ?? (this.totalAmount - this.discountAmount)
        );

        // Can thiệp giảm thủ công
        this.manualDiscountReason = data.manualDiscountReason || null;

        // Phương thức & Dòng tiền thanh toán
        this.paymentMethod = data.paymentMethod || 'CASH';
        this.cashReceived = Number(data.cashReceived || 0);
        this.changeAmount = Number(data.changeAmount || 0);

        // Hủy & Trạng thái
        this.cancelReason = data.cancelReason || null;
        this.cancelledById = data.cancelledById || null;
        this.processingStatus = data.processingStatus || 'paid';
        this.note = data.note || null;

        // Timestamps
        this.createdAt = data.createdAt || null;
        this.updatedAt = data.updatedAt || null;

        // Danh sách các chi tiết món (mảng các InvoiceDetail)
        this.details = Array.isArray(data.details || data.items)
            ? (data.details || data.items).map(item => new InvoiceDetail(item))
            : [];
    }

    // ==========================================
    // DOMAIN HELPER METHODS
    // ==========================================

    isPaid() {
        return this.processingStatus === 'paid';
    }

    isCancelled() {
        return this.processingStatus === 'cancelled';
    }

    getTotalItemCount() {
        return this.details.reduce((sum, item) => sum + item.quantity, 0);
    }
}

export class InvoiceDetail {
    constructor(data = {}) {
        this.detailId = data.detailId || null;
        this.invoiceId = data.invoiceId || null;
        
        this.productId = data.productId || null;
        this.sizeId = data.sizeId || null;

        this.productCode = data.productCode || '';
        this.productName = data.productName || '';
        this.sizeName = data.sizeName || 'Standard';

        // Đơn giá & số lượng
        this.extraPrice = Number(data.extraPrice || 0);
        this.icePercentage = Number(data.icePercentage ?? 100);
        this.sugarPercentage = Number(data.sugarPercentage ?? 100);
        this.unitPrice = Number(data.unitPrice || 0);
        this.quantity = Number(data.quantity || 1);

        this.subtotal = Number(
            data.subtotal ?? ((this.unitPrice + this.extraPrice) * this.quantity)
        );

        this.note = data.note || null;
        this.createdAt = data.createdAt || null;
    }
}

