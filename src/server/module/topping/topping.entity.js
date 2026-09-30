export class Topping {
  constructor(data = {}) {
    this.id = data.id ?? (data.toppingId ? Number(data.toppingId) : null);
    this.code = (data.code ?? data.toppingCode)?.trim() || null;
    this.name = (data.name ?? data.toppingName)?.trim() || null;
    this.price = Number(data.price) || 0;
    this.itemType = data.itemType ?? data.itemType ?? 'INGREDIENT';

    this.semiProductId = data.semiProductId ?? (data.semiProductId ? Number(data.semiProductId) : null);
    this.semiProductCode = (data.semiProductCode ?? data.semiProductCode)?.trim() || null;
    this.semiProductName = (data.semiProductName ?? data.semiProductName)?.trim() || null;

    this.ingredientId = data.ingredientId ?? (data.ingredientId ? Number(data.ingredientId) : null);
    this.ingredientCode = (data.ingredientCode ?? data.ingredientCode)?.trim() || null;
    this.ingredientName = (data.ingredientName ?? data.ingredientName)?.trim() || null;

    this.standardQuantity = Number(data.standardQuantity ?? data.standardQuantity) || 0;
    this.isActive = Boolean(data.isActive ?? data.isActive ?? true);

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
      price: this.price,
      itemType: this.itemType,
      semiProduct: this.semiProductId || this.semiProductCode
        ? { code: this.semiProductCode, name: this.semiProductName }
        : null,
      ingredient: this.ingredientId || this.ingredientCode
        ? { code: this.ingredientCode, name: this.ingredientName }
        : null,
      standardQuantity: this.standardQuantity,
      isActive: this.isActive,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}