export class Branch {
  constructor(data = {}) {
    this.id = data.id ?? (data.branchId ? Number(data.branchId) : null);
    this.code = (data.code ?? data.branchCode)?.trim() || null;
    this.name = (data.name ?? data.branchName)?.trim() || null;
    this.phoneNumber = (data.phoneNumber ?? data.phoneNumber)?.trim() || null;
    this.taxCode = (data.taxCode ?? data.taxCode)?.trim() || null;
    this.legalEntityName = (data.legalEntityName ?? data.legalEntityName)?.trim() || null;

    this.taxDeclarationModel = data.taxDeclarationModel ?? data.taxDeclarationModel ?? 'DEDUCTION';
    this.taxPeriodType = data.taxPeriodType ?? data.taxPeriodType ?? 'QUARTER';
    this.defaultVatRate = data.defaultVatRate !== undefined 
      ? Number(data.defaultVatRate) 
      : (data.defaultVatRate !== undefined ? Number(data.defaultVatRate) : 8.0);
    this.isPricesVatInclusive = data.isPricesVatInclusive ?? data.isPricesVatInclusive ?? true;

    this.defaultInitialBalance = data.defaultInitialBalance !== undefined 
      ? Number(data.defaultInitialBalance) 
      : (data.defaultInitialBalance !== undefined ? Number(data.defaultInitialBalance) : 0);
    this.openingTime = (data.openingTime ?? data.openingTime)?.slice(0, 5) || '07:00';
    this.closingTime = (data.closingTime ?? data.closingTime)?.slice(0, 5) || '22:00';
    this.address = (data.address ?? data.address)?.trim() || null;
    this.isCentralHub = Boolean(data.isCentralHub ?? data.isCentralHub ?? false);
    this.isActive = Boolean(data.isActive ?? data.isActive ?? false);

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  static taxModels = Object.freeze({
    DEDUCTION: 'DEDUCTION',
    DIRECT: 'DIRECT',
  });

  static taxPeriods = Object.freeze({
    QUARTER: 'QUARTER',
    MONTH: 'MONTH',
  });

  toJSON() {
    return {
      code: this.code,
      name: this.name,
      phoneNumber: this.phoneNumber,
      taxCode: this.taxCode,
      legalEntityName: this.legalEntityName,
      taxDeclarationModel: this.taxDeclarationModel,
      taxPeriodType: this.taxPeriodType,
      defaultVatRate: this.defaultVatRate,
      isPricesVatInclusive: this.isPricesVatInclusive,
      defaultInitialBalance: this.defaultInitialBalance,
      openingTime: this.openingTime,
      closingTime: this.closingTime,
      address: this.address,
      isCentralHub: this.isCentralHub,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}