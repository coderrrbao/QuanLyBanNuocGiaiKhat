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

export type CounterAuditTicketStatus = 'draft' | 'pending' | 'completed' | 'cancelled'

export type CounterAuditDetail = {
  detailId: number
  counterId: number
  batchCode: string
  itemName: string
  unit: string
  bookQuantity: number | string
  physicalQuantity: number | string | null
  differenceQuantity: number | string | null
}

export type CounterAuditTicket = {
  ticketId: number
  ticketCode: string
  branchId: number
  branchName: string
  auditTime: string
  employeeId: number | null
  confirmedById: number | null
  note: string | null
  processingStatus: CounterAuditTicketStatus
  detailCount?: number
  details?: CounterAuditDetail[]
}

export type CreateCounterAuditTicketInput = {
  branchId: number
  note?: string
  details: Array<{ counterId: number; physicalQuantity?: number }>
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

  findAuditTickets(branchId: number) {
    return apiRequest<CounterAuditTicket[]>(`counter-inventory/audit-tickets?branchId=${encodeURIComponent(String(branchId))}`)
  },

  getAuditTicket(id: number) {
    return apiRequest<CounterAuditTicket>(`counter-inventory/audit-tickets/${id}`)
  },

  createAuditTicket(input: CreateCounterAuditTicketInput) {
    return apiRequest<CounterAuditTicket>('counter-inventory/audit-tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateAuditTicket(id: number, input: CreateCounterAuditTicketInput) {
    return apiRequest<CounterAuditTicket>(`counter-inventory/audit-tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  confirmAuditTicket(id: number) {
    return apiRequest<CounterAuditTicket>(`counter-inventory/audit-tickets/${id}/confirm`, {
      method: 'POST',
    })
  },

  cancelAuditTicket(id: number) {
    return apiRequest<CounterAuditTicket>(`counter-inventory/audit-tickets/${id}/cancel`, {
      method: 'POST',
    })
  },

  exportToCounter(input: ExportToCounterInput) {
    return apiRequest<Array<{ counterId: number; sourceBatchId: number; exportedQuantity: number | string }>>(
      'counter-inventory/exports',
      { method: 'POST', body: JSON.stringify(input) },
    )
  },
}
