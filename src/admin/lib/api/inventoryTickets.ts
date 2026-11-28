import { apiRequest } from './client'
import type { InventoryItemType } from './inventory'

export type InventoryTicketStatus = 'draft' | 'pending' | 'completed' | 'cancelled'

export type ImportBatchInput = {
  batchId?: number
  itemType: InventoryItemType
  ingredientId?: number
  productId?: number
  quantity: number
  unitCost: number
  importDate?: string
  manufacturedDate?: string
  expiryDate: string
}

export type ImportBatchDetail = ImportBatchInput & {
  batchId: number
  batchCode: string
  itemName: string
  unit: string
  remainingQuantity: number | string
  processingStatus: 'active' | 'expired' | 'disposed' | 'depleted'
}

export type ImportTicket = {
  ticketId: number
  ticketCode: string
  branchId: number
  branchName: string
  importTime: string
  employeeId: number | null
  confirmedById: number | null
  supplierId: number | null
  supplierName: string
  employeeName: string | null
  totalAmount: number | string
  isOpeningStock: boolean
  paymentStatus: 'UNPAID' | 'partiallyPaid' | 'PAID'
  processingStatus: InventoryTicketStatus
  note: string | null
  createdAt: string
  updatedAt: string
  batchCount?: number
  batches?: ImportBatchDetail[]
}

export type CreateImportTicketInput = {
  branchId: number
  supplierId?: number
  supplierName?: string
  importTime?: string
  note?: string
  batches: ImportBatchInput[]
}

export type DisposalDetailInput = {
  batchId: number
  quantity: number
}

export type DisposalDetail = DisposalDetailInput & {
  detailId: number
  batchCode: string
  itemType: InventoryItemType
  productId: number | null
  ingredientId: number | null
  itemName: string
  unit: string
  unitCost: number | string
  totalCost: number | string
  remainingQuantity?: number | string
  processingStatus?: string
}

export type DisposalTicket = {
  ticketId: number
  ticketCode: string
  branchId: number
  branchName: string
  disposalTime: string
  employeeId: number | null
  createdByRole: string
  confirmedById: number | null
  supplierId: number | null
  shiftId: number | null
  inventoryScope?: 'BRANCH' | 'COUNTER'
  reason: string
  evidenceImageUrl: string | null
  note: string | null
  totalAmount: number | string
  processingStatus: string
  createdAt: string
  updatedAt: string
  detailCount?: number
  details?: DisposalDetail[]
}

export type CreateDisposalTicketInput = {
  branchId: number
  disposalTime?: string
  shiftId?: number
  reason: string
  evidenceImageUrl?: string
  note?: string
  details: DisposalDetailInput[]
}

export type AuditDetailInput = {
  batchId: number
  physicalQuantity?: number
}

export type AuditDetail = Omit<AuditDetailInput, 'physicalQuantity'> & {
  detailId: number
  batchCode: string
  itemType: InventoryItemType
  productId: number | null
  ingredientId: number | null
  itemName: string
  unit: string
  bookQuantity: number | string
  physicalQuantity: number | string | null
  differenceQuantity: number | string | null
}

export type AuditTicket = {
  ticketId: number
  ticketCode: string
  branchId: number
  branchName: string
  auditTime: string
  shiftId: number | null
  employeeId: number | null
  confirmedById: number | null
  note: string | null
  processingStatus: InventoryTicketStatus
  detailCount?: number
  createdAt: string
  updatedAt: string
  details?: AuditDetail[]
}

export type CreateAuditTicketInput = {
  branchId: number
  shiftId?: number
  note?: string
  details: AuditDetailInput[]
}

export const inventoryTickets = {
  findImportTickets(branchId?: number) {
    const query = branchId === undefined ? '' : `?branchId=${encodeURIComponent(String(branchId))}`
    return apiRequest<ImportTicket[]>(`inventory/import-tickets${query}`)
  },

  getImportTicket(id: number) {
    return apiRequest<ImportTicket>(`inventory/import-tickets/${id}`)
  },

  createImportTicket(input: CreateImportTicketInput) {
    return apiRequest<ImportTicket>('inventory/import-tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateImportTicket(id: number, input: CreateImportTicketInput) {
    return apiRequest<ImportTicket>(`inventory/import-tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  cancelImportTicket(id: number) {
    return apiRequest<ImportTicket>(`inventory/import-tickets/${id}/cancel`, {
      method: 'PATCH',
    })
  },

  findDisposalTickets(branchId?: number) {
    const query = branchId === undefined ? '' : `?branchId=${encodeURIComponent(String(branchId))}`
    return apiRequest<DisposalTicket[]>(`inventory/disposal-tickets${query}`)
  },

  getDisposalTicket(id: number) {
    return apiRequest<DisposalTicket>(`inventory/disposal-tickets/${id}`)
  },

  createDisposalTicket(input: CreateDisposalTicketInput) {
    return apiRequest<DisposalTicket>('inventory/disposal-tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  approveDisposalTicket(id: number) {
    return apiRequest<DisposalTicket>(`inventory/disposal-tickets/${id}/approve`, {
      method: 'PATCH',
    })
  },

  cancelDisposalTicket(id: number) {
    return apiRequest<DisposalTicket>(`inventory/disposal-tickets/${id}/cancel`, {
      method: 'PATCH',
    })
  },

  findAuditTickets(branchId?: number) {
    const query = branchId === undefined ? '' : `?branchId=${encodeURIComponent(String(branchId))}`
    return apiRequest<AuditTicket[]>(`inventory/audit-tickets${query}`)
  },

  getAuditTicket(id: number) {
    return apiRequest<AuditTicket>(`inventory/audit-tickets/${id}`)
  },

  createAuditTicket(input: CreateAuditTicketInput) {
    return apiRequest<AuditTicket>('inventory/audit-tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateAuditTicket(id: number, input: CreateAuditTicketInput) {
    return apiRequest<AuditTicket>(`inventory/audit-tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  confirmAuditTicket(id: number, note?: string) {
    return apiRequest<AuditTicket>(`inventory/audit-tickets/${id}/confirm`, {
      method: 'POST',
      body: JSON.stringify(note ? { note } : {}),
    })
  },

  cancelAuditTicket(id: number) {
    return apiRequest<AuditTicket>(`inventory/audit-tickets/${id}/cancel`, {
      method: 'POST',
    })
  },
}
