import { apiRequest } from './client'
import type { InventoryItemType } from './inventory'

export type CounterInventoryStockRecord = {
  branchId: number
  branchName: string
  itemType: InventoryItemType
  productId: number | null
  ingredientId: number | null
  itemName: string
  unit: string
  remainingQuantity: number | string
  inventoryValue: number | string
  activeBatchCount: number
  nearestExpiryDate: string | null
}

export type CounterInventoryBatchRecord = {
  counterId: number
  branchId: number
  branchName: string
  sourceBatchId: number
  itemType: InventoryItemType
  productId: number | null
  ingredientId: number | null
  itemName: string
  unit: string
  batchCode: string
  expiryDate: string
  exportedQuantity: number | string
  remainingQuantity: number | string
  unitCost: number | string
  status: 'ACTIVE' | 'DEPLETED' | 'DISPOSED'
  createdAt: string
}

export type ExportToCounterInput = {
  branchId: number
  itemType: InventoryItemType
  itemId: number
  quantity: number
}

function branchQuery(branchId: number, itemType?: InventoryItemType) {
  const query = new URLSearchParams({ branchId: String(branchId) })
  if (itemType) query.set('itemType', itemType)
  return query.toString()
}

export const counterInventory = {
  findStock(branchId: number, itemType?: InventoryItemType) {
    return apiRequest<CounterInventoryStockRecord[]>(`counter-inventory/stock?${branchQuery(branchId, itemType)}`)
  },

  findBatches(branchId: number, itemType?: InventoryItemType) {
    return apiRequest<CounterInventoryBatchRecord[]>(`counter-inventory/batches?${branchQuery(branchId, itemType)}`)
  },

  exportToCounter(input: ExportToCounterInput) {
    return apiRequest<Array<{ counterId: number; sourceBatchId: number; exportedQuantity: number | string }>>(
      'counter-inventory/exports',
      { method: 'POST', body: JSON.stringify(input) },
    )
  },
}
