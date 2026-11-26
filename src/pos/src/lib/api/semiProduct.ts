import { apiRequest } from './client'

export type SemiProductComponent = {
  recipeDetailId: number | null
  componentType: 'INGREDIENT' | 'semiProduct' | null
  ingredientId: number | null
  componentSemiProductId: number | null
  componentName: string | null
  componentUnit: string | null
  quantity: number | string | null
  lossPercentage: number | string | null
  isOptional: boolean | null
}

export type SemiProductCatalogItem = {
  semiProductId: number
  semiProductCode: string
  semiProductName: string
  outputUnit: string
  batchStandardOutput: number | string
  shelfLifeHours: number | string
  prepTimeMinutes: number
  storageGuide: string | null
  recipeId: number | null
  recipeCode: string | null
  recipeNote: string | null
  components: SemiProductComponent[]
}

export type SemiProductBatch = {
  batchId: number
  batchCode: string
  branchId: number
  shiftId: number | null
  semiProductId: number
  semiProductName: string
  outputUnit: string
  cookedById: number | null
  cookedByName: string | null
  batchCount: number | string
  actualProducedQuantity: number | string
  remainingQuantity: number | string
  cookedAt: string
  expiresAt: string
  totalCost: number | string
  unitCost: number | string
  status: 'ACTIVE' | 'DEPLETED' | 'EXPIRED' | 'DISPOSED'
  note: string | null
  hasConsumptionLedger: boolean
}

export type SemiProductBatchDetails = SemiProductBatch & {
  consumptions: Array<{
    consumptionId: number
    recipeDetailId: number | null
    componentType: 'INGREDIENT' | 'semiProduct'
    ingredientId: number | null
    componentSemiProductId: number | null
    componentName: string
    componentUnit: string
    counterId: number | null
    counterBatchCode: string | null
    sourceSemiBatchId: number | null
    sourceBatchCode: string | null
    quantity: number | string
    unitCost: number | string
    reversedAt: string | null
    reversalReason: string | null
    createdAt: string
  }>
}

export const semiProduct = {
  getCatalog() {
    return apiRequest<SemiProductCatalogItem[]>('semi-product-batches/catalog')
  },
  findAll() {
    return apiRequest<SemiProductBatch[]>('semi-product-batches')
  },
  findById(id: number) {
    return apiRequest<SemiProductBatchDetails>(`semi-product-batches/${id}`)
  },
  create(input: { semiProductId: number; batchCount: number; note?: string }) {
    return apiRequest<SemiProductBatchDetails>('semi-product-batches', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  update(id: number, input: { batchCount?: number; note?: string }) {
    return apiRequest<SemiProductBatchDetails>(`semi-product-batches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },
  updateRemaining(id: number, input: { remainingQuantity: number; reason: string }) {
    return apiRequest<SemiProductBatchDetails>(`semi-product-batches/${id}/remaining`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },
  dispose(id: number, input: { disposition: 'CANCEL' | 'WASTE'; reason: string }) {
    return apiRequest<SemiProductBatchDetails>(`semi-product-batches/${id}/dispose`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
}
