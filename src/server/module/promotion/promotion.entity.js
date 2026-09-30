export class Promotion {
  constructor(data = {}) {
    this.id = data.id ?? (data.promotionId ? Number(data.promotionId) : null);
    this.code = (data.code ?? data.promotionCode)?.trim() || null;
    this.name = (data.name ?? data.promotionName)?.trim() || null;
    this.type = data.type ?? data.promotionType ?? Promotion.TYPES.AUTO;
    this.voucherCode = (data.voucherCode ?? data.voucherCode)?.trim() || null;


    const categoryId = data.category?.id ?? data.categoryId ?? (data.categoryId ? Number(data.categoryId) : null);
    const categoryCode = (data.category?.code ?? data.categoryCode ?? data.categoryCode)?.trim() || null;
    const categoryName = (data.category?.name ?? data.categoryName ?? data.categoryName)?.trim() || null;

    this.category = (categoryId || categoryCode)
      ? { id: categoryId, code: categoryCode, name: categoryName }
      : null;

    const productId = data.product?.id ?? data.productId ?? (data.productId ? Number(data.productId) : null);
    const productCode = (data.product?.code ?? data.productCode ?? data.productCode)?.trim() || null;
    const productName = (data.product?.name ?? data.productName ?? data.productName)?.trim() || null;

    this.product = (productId || productCode)
      ? { id: productId, code: productCode, name: productName }
      : null;

    const branchId = data.branch?.id ?? data.branchId ?? (data.branchId ? Number(data.branchId) : null);
    const branchCode = (data.branch?.code ?? data.branchCode ?? data.branchCode)?.trim() || null;
    const branchName = (data.branch?.name ?? data.branchName ?? data.branchName)?.trim() || null;

    this.branch = (branchId || branchCode)
      ? { id: branchId, code: branchCode, name: branchName }
      : null;

    this.discountPercentage = Number(data.discountPercentage ?? data.discountPercentage) || 0;

    const rawStart = data.startDate ?? data.startDate;
    this.startDate = rawStart ? new Date(rawStart) : null;

    const rawEnd = data.endDate ?? data.endDate;
    this.endDate = rawEnd ? new Date(rawEnd) : null;

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  static TYPES = Object.freeze({
    AUTO: 'AUTO',
    VOUCHER: 'VOUCHER',
  });

  isVoucher() {
    return this.type === Promotion.TYPES.VOUCHER;
  }

  isValidNow() {
    if (this.deletedAt) return false;
    const now = new Date();
    if (this.startDate && now < this.startDate) return false;
    if (this.endDate) {
      const endOfDay = new Date(this.endDate);
      endOfDay.setHours(23, 59, 59, 999);
      if (now > endOfDay) return false;
    }
    return true;
  }

  toJSON() {
    return {
      code: this.code,
      name: this.name,
      type: this.type,
      voucherCode: this.voucherCode,
      discountPercentage: this.discountPercentage,
      category: this.category
        ? {
            code: this.category.code,
            name: this.category.name,
          }
        : null,
      product: this.product
        ? {
            code: this.product.code,
            name: this.product.name,
          }
        : null,
      branch: this.branch
        ? {
            code: this.branch.code,
            name: this.branch.name,
          }
        : null,
      startDate: this.startDate ? this.startDate.toISOString().slice(0, 10) : null,
      endDate: this.endDate ? this.endDate.toISOString().slice(0, 10) : null,
      isActive: this.isValidNow(),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}