import { Topping } from '../topping/topping.entity.js';

export class Category {
  constructor(data = {}) {
    this.id = data.id ?? (data.categoryId ? Number(data.categoryId) : null);
    this.code = (data.code ?? data.categoryCode)?.trim() || null;
    this.name = (data.name ?? data.categoryName)?.trim() || null;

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
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

export class ProductSize {
  constructor(data = {}) {
    this.id = data.id ?? (data.sizeId ? Number(data.sizeId) : null);
    this.productId = data.productId ?? (data.productId ? Number(data.productId) : null);
    this.name = (data.name ?? data.sizeName)?.trim() || null;
    this.extraPrice = Number(data.extraPrice ?? data.extraPrice) || 0;
    this.ingredientPercentage = Number(data.ingredientPercentage ?? data.ingredientPercentage) || 100;

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  toJSON() {
    return {
      name: this.name,
      extraPrice: this.extraPrice,
      ingredientPercentage: this.ingredientPercentage,
    };
  }
}

export class Recipe {
  constructor(data = {}) {
    this.id = data.id ?? (data.recipeId ? Number(data.recipeId) : null);
    this.code = (data.code ?? data.recipeCode)?.trim() || null;
    this.targetType = data.targetType ?? data.targetType ?? 'PRODUCT';
    this.productId = data.productId ?? (data.productId ? Number(data.productId) : null);
    this.semiProductId = data.semiProductId ?? (data.semiProductId ? Number(data.semiProductId) : null);
    this.note = (data.note ?? data.note)?.trim() || null;

    this.details = Array.isArray(data.details)
      ? data.details.map(d => ({
        id: d.id ?? (d.recipeDetailId ? Number(d.recipeDetailId) : null),
        componentType: d.componentType ?? d.componentType ?? 'INGREDIENT',
        ingredientId: d.ingredientId ?? (d.ingredientId ? Number(d.ingredientId) : null),
        ingredientCode: (d.ingredientCode ?? d.ingredientCode)?.trim() || null,
        ingredientName: (d.ingredientName ?? d.ingredientName)?.trim() || null,
        semiProductId: d.semiProductId ?? (d.componentSemiProductId ? Number(d.componentSemiProductId) : null),
        semiProductCode: (d.semiProductCode ?? d.semiProductCode)?.trim() || null,
        semiProductName: (d.semiProductName ?? d.semiProductName)?.trim() || null,
        quantity: Number(d.quantity) || 0,
        lossPercentage: Number(d.lossPercentage ?? d.lossPercentage) || 0,
        isOptional: Boolean(d.isOptional ?? d.isOptional ?? false),
      }))
      : [];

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
      note: this.note,
      details: this.details.map(d => ({
        componentType: d.componentType,
        ingredient: d.ingredientId || d.ingredientCode
          ? { code: d.ingredientCode, name: d.ingredientName }
          : null,
        semiProduct: d.semiProductId || d.semiProductCode
          ? { code: d.semiProductCode, name: d.semiProductName }
          : null,
        quantity: d.quantity,
        lossPercentage: d.lossPercentage,
        isOptional: d.isOptional,
      })),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}

export class ProductBranchPrice {
  constructor(data = {}) {
    this.id = data.id ?? (data.branchPriceId ? Number(data.branchPriceId) : null);
    this.branchId = data.branchId ?? (data.branchId ? Number(data.branchId) : null);
    this.branchCode = (data.branchCode ?? data.branchCode)?.trim() || null;
    this.branchName = (data.branchName ?? data.branchName)?.trim() || null;
    this.customPrice = Number(data.customPrice ?? data.customPrice) || 0;
  }

  toJSON() {
    return {
      branch: this.branchCode ? { code: this.branchCode, name: this.branchName } : null,
      customPrice: this.customPrice,
    };
  }
}

export class Product {
  constructor(data = {}) {
    this.id = data.id ?? (data.productId ? Number(data.productId) : null);
    this.code = (data.code ?? data.productCode)?.trim() || null;
    this.name = (data.name ?? data.productName)?.trim() || null;

    if (data.category instanceof Category) {
      this.category = data.category;
    } else if (data.category || data.categoryId || data.categoryId) {
      this.category = new Category({
        id: data.category?.id ?? data.categoryId ?? data.categoryId,
        code: data.category?.code ?? data.categoryCode ?? data.categoryCode,
        name: data.category?.name ?? data.categoryName ?? data.categoryName,
      });
    } else {
      this.category = null;
    }

    this.price = Number(data.price) || 0;
    this.outputVatRate = data.outputVatRate !== undefined
      ? Number(data.outputVatRate)
      : (data.outputVatRate !== undefined ? Number(data.outputVatRate) : 8.0);

    this.type = data.type ?? data.productType ?? 'processed';
    this.imageUrl = (data.imageUrl ?? data.imageUrl)?.trim() || null;
    this.volume = data.volume !== undefined && data.volume !== null ? Number(data.volume) : null;
    this.unit = (data.unit ?? data.unit)?.trim() || 'ly';
    this.processingStatus = data.processingStatus ?? data.processingStatus ?? 'active';

    this.sizes = Array.isArray(data.sizes)
      ? data.sizes.map(s => (s instanceof ProductSize ? s : new ProductSize(s)))
      : [];

    if (data.recipe instanceof Recipe) {
      this.recipe = data.recipe;
    } else if (data.recipe || data.recipeId) {
      this.recipe = new Recipe(data.recipe || {
        id: data.recipeId,
        code: data.recipeCode,
        note: data.recipeNote,
        details: data.recipeDetails || [],
      });
    } else {
      this.recipe = null;
    }

    this.allowedToppings = Array.isArray(data.allowedToppings)
      ? data.allowedToppings.map(t => (t instanceof Topping ? t : new Topping(t)))
      : [];

    this.branchPrices = Array.isArray(data.branchPrices)
      ? data.branchPrices.map(bp => (bp instanceof ProductBranchPrice ? bp : new ProductBranchPrice(bp)))
      : [];

    const rawCreated = data.createdAt ?? data.createdAt;
    this.createdAt = rawCreated ? new Date(rawCreated) : null;

    const rawUpdated = data.updatedAt ?? data.updatedAt;
    this.updatedAt = rawUpdated ? new Date(rawUpdated) : null;

    const rawDeleted = data.deletedAt ?? data.deletedAt;
    this.deletedAt = rawDeleted ? new Date(rawDeleted) : null;
  }

  isProcessed() {
    return this.type === 'processed';
  }

  getPriceForBranch(branchCode) {
    if (!branchCode) return this.price;
    const branchPrice = this.branchPrices.find(bp => bp.branchCode === branchCode);
    return branchPrice ? branchPrice.customPrice : this.price;
  }

  toJSON() {
    return {
      code: this.code,
      name: this.name,
      price: this.price,
      outputVatRate: this.outputVatRate,
      type: this.type,
      imageUrl: this.imageUrl,
      volume: this.volume,
      unit: this.unit,
      processingStatus: this.processingStatus,
      category: this.category ? this.category.toJSON() : null,
      sizes: this.sizes.map(s => s.toJSON()),
      recipe: this.recipe ? this.recipe.toJSON() : null,
      allowedToppings: this.allowedToppings.map(t => t.toJSON()),
      branchPrices: this.branchPrices.map(bp => bp.toJSON()),
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}