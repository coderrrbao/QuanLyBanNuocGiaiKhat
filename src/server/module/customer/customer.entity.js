export class Customer {
  constructor(data = {}) {
    this.id = data.id ?? (data.customerId ? Number(data.customerId) : null);
    this.code = (data.code ?? data.customerCode)?.trim() || null;
    this.phoneNumber = (data.phoneNumber ?? data.phoneNumber)?.trim() || null;
    this.fullName = (data.fullName ?? data.fullName)?.trim() || null;
    this.gender = data.gender ?? null;
    this.totalSpent = Number(data.totalSpent ?? data.totalSpent) || 0;

    // Gom nhóm Tier (Hạng thành viên)
    const tierId = data.tier?.id ?? data.tierId ?? (data.tierId ? Number(data.tierId) : null);
    const tierCode = (data.tier?.code ?? data.tierCode ?? data.tierCode)?.trim() || null;
    const tierName = (data.tier?.name ?? data.tierName ?? data.tierName)?.trim() || null;
    const discountPercentage = data.tier?.discountPercentage !== undefined
      ? Number(data.tier.discountPercentage)
      : (data.discountPercentage !== undefined ? Number(data.discountPercentage) : null);

    this.tier = (tierId || tierCode)
      ? {
          id: tierId,
          code: tierCode,
          name: tierName,
          discountPercentage,
        }
      : null;

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  getDisplayName() {
    if (this.fullName) return this.fullName;
    if (!this.phoneNumber) return 'Khách vãng lai';
    const cleanPhone = this.phoneNumber.replace(/\D/g, '');
    if (cleanPhone.length >= 7) {
      const prefix = cleanPhone.slice(0, 3);
      const suffix = cleanPhone.slice(-3);
      return `Khách ${prefix}***${suffix}`;
    }
    return `Khách ${cleanPhone}`;
  }

  toJSON() {
    return {
      code: this.code,
      phoneNumber: this.phoneNumber,
      fullName: this.fullName,
      displayName: this.getDisplayName(),
      gender: this.gender,
      totalSpent: this.totalSpent,
      tier: this.tier
        ? {
            code: this.tier.code,
            name: this.tier.name,
            discountPercentage: this.tier.discountPercentage,
          }
        : null,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}