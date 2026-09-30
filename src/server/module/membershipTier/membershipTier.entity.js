export class MembershipTier {
  constructor(data = {}) {
    this.id = data.id ?? (data.tierId ? Number(data.tierId) : null);
    this.code = (data.code ?? data.tierCode)?.trim() || null;
    this.name = (data.name ?? data.tierName)?.trim() || null;

    this.discountPercentage = data.discountPercentage !== undefined
      ? Number(data.discountPercentage)
      : (data.discountPercentage !== undefined ? Number(data.discountPercentage) : 0);

    this.minSpendingRequired = data.minSpendingRequired !== undefined
      ? Number(data.minSpendingRequired)
      : (data.minSpendingRequired !== undefined ? Number(data.minSpendingRequired) : 0);

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  toJSON() {
    return {
      code: this.code,
      name: this.name,
      discountPercentage: this.discountPercentage,
      minSpendingRequired: this.minSpendingRequired,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}