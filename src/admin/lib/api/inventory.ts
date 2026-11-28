import { apiRequest } from './client'

export type InventoryItemType = 'INGREDIENT' | 'PRODUCT'

export type InventoryStockRecord = {
  branchId: number
  branchName: string
  itemType: InventoryItemType
  productId: number | null
  ingredientId: number | null
  itemCode: string
  itemName: string
  unit: string
  categoryName: string
  retailPrice: number | string | null
  remainingQuantity: number | string
  activeBatchCount: number
  nearestExpiryDate: string | null
  minThreshold: number | string
  averageUnitCost: number | string
  inventoryValue: number | string
  expiringSoonBatchCount: number
}

export type InventoryBatchRecord = {
  batchId: number
  batchCode: string
  branchId: number
  branchName: string
  ticketId: number | null
  ticketCode: string
  supplierId: number | null
  supplierName: string
  itemType: InventoryItemType
  productId: number | null
  ingredientId: number | null
  itemName: string
  unit: string
  quantity: number | string
  remainingQuantity: number | string
  importDate: string
  manufacturedDate: string | null
  expiryDate: string
  unitCost: number | string
  processingStatus: 'active' | 'expired' | 'disposed' | 'depleted'
}

export type CreateInventoryImportInput = {
  branchId: number
  supplierId?: number
  supplierName?: string
  note?: string
  batches: Array<{
    itemType: InventoryItemType
    ingredientId?: number
    productId?: number
    quantity: number
    unitCost: number
    expiryDate: string
  }>
}

export type CreateInventoryDisposalInput = {
  branchId: number
  reason: string
  details: Array<{ batchId: number; quantity: number }>
}

export const inventory = {
  findStock(branchId: number, itemType?: InventoryItemType) {
    const query = new URLSearchParams({ branchId: String(branchId) })
    if (itemType) query.set('itemType', itemType)
    return apiRequest<InventoryStockRecord[]>(`inventory/stock?${query}`)
  },

  findBatches(branchId: number, itemType?: InventoryItemType) {
    const query = new URLSearchParams({ branchId: String(branchId) })
    if (itemType) query.set('itemType', itemType)
    return apiRequest<InventoryBatchRecord[]>(`inventory/batches?${query}`)
  },

  createImportTicket(input: CreateInventoryImportInput) {
    return apiRequest<{ ticketId: number; ticketCode: string }>('inventory/import-tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  createDisposalTicket(input: CreateInventoryDisposalInput) {
    return apiRequest<{ ticketId: number; ticketCode: string }>('inventory/disposal-tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
}
