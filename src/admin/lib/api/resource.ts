import { apiRequest } from './client'

type ResourceRequestOptions = {
  notifyError?: boolean
}

export function createResourceApi<TRecord>(path: string) {
  const endpoint = path.replace(/^\/+|\/+$/g, '')

  return {
    findAll(options?: ResourceRequestOptions) {
      return apiRequest<TRecord[]>(endpoint, options)
    },
    findById(id: number | string, options?: ResourceRequestOptions) {
      return apiRequest<TRecord>(`${endpoint}/${encodeURIComponent(String(id))}`, options)
    },
    create(input: Partial<TRecord>, options?: ResourceRequestOptions) {
      return apiRequest<TRecord>(endpoint, {
        ...options,
        method: 'POST',
        body: JSON.stringify(input),
      })
    },
    update(id: number | string, patch: Partial<TRecord>, options?: ResourceRequestOptions) {
      return apiRequest<TRecord>(`${endpoint}/${encodeURIComponent(String(id))}`, {
        ...options,
        method: 'PATCH',
        body: JSON.stringify(patch),
      })
    },
    delete(id: number | string, options?: ResourceRequestOptions) {
      return apiRequest<TRecord>(`${endpoint}/${encodeURIComponent(String(id))}`, {
        ...options,
        method: 'DELETE',
      })
    },
  }
}

export type BranchProductPriceRecord = {
  branchPriceId: number
  branchId: number
  productId: number
  customPrice: number | string
}

export type AllowedToppingRecord = {
  productId: number
  toppingId: number
}

export type SupplierItemRecord = {
  supplierItemId: number
  supplierId: number
  itemType: 'INGREDIENT' | 'PRODUCT'
  ingredientId: number | null
  productId: number | null
  unitCost: number | string
  effectiveDate: string
}

export type SemiProductRecord = {
  semiProductId: number
  semiProductCode: string
  semiProductName: string
  outputUnit: string
  batchStandardOutput: number | string
  shelfLifeHours: number | string
  prepTimeMinutes: number
  storageGuide: string | null
  standardCostPerUnit: number | string
  isActive: boolean
}

export type RecipeRecord = {
  recipeId: number
  recipeCode: string
  targetType: 'PRODUCT' | 'semiProduct'
  productId: number | null
  semiProductId: number | null
  note: string | null
  isActive: boolean
}

export type RecipeDetailRecord = {
  recipeDetailId: number
  recipeId: number
  componentType: 'INGREDIENT' | 'semiProduct'
  ingredientId: number | null
  componentSemiProductId: number | null
  quantity: number | string
  lossPercentage: number | string
  isOptional: boolean
}

export type ProductSizeRecord = {
  sizeId: number
  productId: number
  sizeName: string
  sizeCode: string
  extraPrice: number | string
  ingredientPercentage: number
}

export const branchProductPrices = createResourceApi<BranchProductPriceRecord>('branch/resources/product-prices')
export const allowedToppings = createResourceApi<AllowedToppingRecord>('product/resources/allowed-toppings')
export const supplierItems = createResourceApi<SupplierItemRecord>('catalog/supplier-items')
export const semiProducts = createResourceApi<SemiProductRecord>('product/resources/semi-products')
export const recipes = createResourceApi<RecipeRecord>('product/resources/recipes')
export const recipeDetails = createResourceApi<RecipeDetailRecord>('product/resources/recipe-details')
export const productSizes = createResourceApi<ProductSizeRecord>('product/resources/sizes')
