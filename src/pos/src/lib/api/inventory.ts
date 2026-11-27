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
