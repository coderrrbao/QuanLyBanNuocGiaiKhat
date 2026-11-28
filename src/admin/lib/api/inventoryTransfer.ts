import { apiRequest } from './client'

export type InventoryTransferStatus = 'pending' | 'inTransit' | 'completed' | 'cancelled'

export type InventoryTransferTicket = {
  transferId: number
  transferCode: string
  fromBranchId: number
  fromBranchName: string
  toBranchId: number
  toBranchName: string
  createdById: number | null
  receivedById: number | null
  transferStatus: InventoryTransferStatus
  dispatchedAt: string | null
  receivedAt: string | null
  note: string | null
  detailCount?: number
  createdAt: string
  updatedAt: string
}

export type InventoryTransferDetail = {
  detailId: number
  batchId: number
  batchCode: string
  itemType: 'INGREDIENT' | 'PRODUCT'
  productId: number | null
  ingredientId: number | null
  itemName: string
  unit: string
  expiryDate: string
  quantity: number | string
  receivedBatchCode: string | null
}

export type InventoryTransferTicketDetail = InventoryTransferTicket & {
  details: InventoryTransferDetail[]
}

export type CreateInventoryTransferInput = {
  fromBranchId: number
  toBranchId: number
  note?: string
  details: Array<{ batchId: number; quantity: number }>
}

export const inventoryTransfer = {
  findTickets(branchId?: number) {
    const query = branchId === undefined ? '' : `?branchId=${encodeURIComponent(String(branchId))}`
    return apiRequest<InventoryTransferTicket[]>(`inventory/transfers${query}`)
  },

  getTicket(id: number) {
    return apiRequest<InventoryTransferTicketDetail>(`inventory/transfers/${id}`)
  },

  createTicket(input: CreateInventoryTransferInput) {
    return apiRequest<InventoryTransferTicket>('inventory/transfers', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateTicket(id: number, input: CreateInventoryTransferInput) {
    return apiRequest<InventoryTransferTicket>(`inventory/transfers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  cancelTicket(id: number) {
    return apiRequest<InventoryTransferTicket>(`inventory/transfers/${id}/cancel`, {
      method: 'PATCH',
    })
  },

  dispatchTicket(id: number) {
    return apiRequest<InventoryTransferTicket>(`inventory/transfers/${id}/dispatch`, {
      method: 'POST',
    })
  },

  receiveTicket(id: number) {
    return apiRequest<InventoryTransferTicket>(`inventory/transfers/${id}/receive`, {
      method: 'POST',
    })
  },
}
