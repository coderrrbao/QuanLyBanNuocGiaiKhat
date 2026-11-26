import { apiRequest } from './client'

export type AdminInvoiceRecord = {
  invoiceId: number
  invoiceCode: string
  branchId: number
  branchNameSnapshot: string | null
  shiftId: number
  employeeId: number
  employeeNameSnapshot: string | null
  customerNameSnapshot: string | null
  totalAmount: number | string
  discountAmount: number | string
  finalAmount: number | string
  paymentMethod: 'CASH' | 'bankTransfer' | 'WALLET' | 'SPLIT'
  cashReceived: number | string
  changeAmount: number | string
  cancelReason: string | null
  processingStatus: string
  createdAt: string
  updatedAt: string
}

export type TopProductRecord = {
  productId: number | null
  name: string
  sold: number
  revenue: number | string
}

export type AdminInvoiceDetail = AdminInvoiceRecord & {
  items: Array<{
    detailId: number
    productName: string
    sizeName: string
    quantity: number
    unitPrice: number | string
    extraPrice: number | string
    subtotal: number | string
    icePercentage: number
    sugarPercentage: number
    toppings: Array<{
      toppingName: string
      quantity: number
      subtotal: number | string
    }>
  }>
}

export const invoice = {
  findAll(branchId?: number) {
    const query = branchId === undefined ? '' : `?branchId=${branchId}`
    return apiRequest<AdminInvoiceRecord[]>(`invoice${query}`)
  },
  findTopProducts(query: { fromDate?: string; toDate?: string } = {}) {
    const params = new URLSearchParams()
    if (query.fromDate) params.set('fromDate', query.fromDate)
    if (query.toDate) params.set('toDate', query.toDate)
    const search = params.toString()
    return apiRequest<TopProductRecord[]>(`invoice/reports/top-products${search ? `?${search}` : ''}`)
  },
  findByCode(invoiceCode: string) {
    return apiRequest<AdminInvoiceDetail>(`invoice/${encodeURIComponent(invoiceCode)}`)
  },
  cancel(invoiceCode: string, reason: string, cancelledById?: number | null) {
    return apiRequest<AdminInvoiceRecord>(`invoice/${encodeURIComponent(invoiceCode)}`, {
      method: 'PUT',
      body: JSON.stringify({
        processingStatus: 'cancelled',
        cancelReason: reason,
        cancelledById: cancelledById ?? undefined,
      }),
    })
  },
}
