import { posAuthStore } from '../auth-store'
import { apiRequest } from './client'

export type CounterStockRecord = {
  branchId: number
  branchName: string
  itemType: 'INGREDIENT' | 'PRODUCT'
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
  itemType: 'INGREDIENT' | 'PRODUCT'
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
}

export type CounterDisposalTicketRecord = {
  ticketId: number
  ticketCode: string
  branchId: number
  branchName: string
  disposalTime: string
  inventoryScope: 'BRANCH' | 'COUNTER'
  reason: string
  totalAmount: number | string
  processingStatus: string
  detailCount?: number
  details?: Array<{ counterId: number; quantity: number }>
}

export type WarehouseStockRecord = {
  branchId: number
  branchName: string
  itemType: 'INGREDIENT' | 'PRODUCT'
  productId: number | null
  ingredientId: number | null
  itemCode: string
  itemName: string
  unit: string
  categoryName: string
  remainingQuantity: number | string
  activeBatchCount: number
  nearestExpiryDate: string | null
  minThreshold: number | string
}

function requireBranchId() {
  const branchId = posAuthStore.getSession()?.employee.branchId
  if (!branchId) throw new Error('Phiên POS chưa có thông tin chi nhánh.')
  return branchId
}

export const inventory = {
  findAll() {
    const branchId = requireBranchId()
    return apiRequest<CounterStockRecord[]>(`counter-inventory/stock?branchId=${branchId}`)
  },
  findBatches() {
    const branchId = requireBranchId()
    return apiRequest<CounterInventoryBatchRecord[]>(`counter-inventory/batches?branchId=${branchId}`)
  },
  findWarehouseStock() {
    const branchId = requireBranchId()
    return apiRequest<WarehouseStockRecord[]>(`inventory/stock?branchId=${branchId}`)
  },
  exportToCounter(input: {
    itemType: 'INGREDIENT' | 'PRODUCT'
    itemId: number
    quantity: number
  }) {
    return apiRequest<Array<{ counterId: number; sourceBatchId: number; exportedQuantity: number }>>(
      'counter-inventory/exports',
      {
        method: 'POST',
        body: JSON.stringify({ ...input, branchId: requireBranchId() }),
      },
    )
  },
  findDisposalTickets() {
    return apiRequest<CounterDisposalTicketRecord[]>('inventory/disposal-tickets')
  },
  createDisposalTicket(input: {
    reason: string
    note?: string
    shiftId?: number
    details: Array<{ counterId: number; quantity: number }>
  }) {
    return apiRequest<CounterDisposalTicketRecord>('inventory/disposal-tickets', {
      method: 'POST',
      body: JSON.stringify({ ...input, inventoryScope: 'COUNTER' }),
    })
  },
}
