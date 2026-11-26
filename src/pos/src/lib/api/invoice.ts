import { posAuthStore } from '../auth-store'
import { apiRequest } from './client'

export type OrderItemInput = {
  productId: number
  sizeId?: number
  quantity: number
  toppings: Array<{ toppingId: number; quantity: number }>
  icePercentage: number
  sugarPercentage: number
}

export type CreateInvoiceInput = {
  customerId?: number
  payment: 'cash' | 'transfer'
  cashReceived: number
  voucherCode?: string
  items: OrderItemInput[]
}

export type InvoiceRecord = {
  invoiceId: number
  invoiceCode: string
  branchId: number
  shiftId: number
  employeeId: number
  customerId: number | null
  totalAmount: number | string
  discountAmount: number | string
  finalAmount: number | string
  paymentMethod: 'CASH' | 'bankTransfer' | 'WALLET'
  cashReceived: number | string
  changeAmount: number | string
  processingStatus: string
  createdAt: string
}

export type InvoiceLine = {
  detailId: number
  productId: number | null
  productCode: string
  productName: string
  sizeId: number | null
  sizeName: string
  icePercentage: number
  sugarPercentage: number
  extraPrice: number | string
  unitPrice: number | string
  quantity: number
  subtotal: number | string
  toppings: Array<{
    toppingId: number | null
    toppingName: string
    quantity: number
    unitPrice: number | string
    subtotal: number | string
  }>
}

function requireShift() {
  const shift = posAuthStore.getSession()?.shift
  if (!shift) throw new Error('Chưa có ca làm việc đang mở.')
  return shift
}

export const invoice = {
  findMyShift() {
    const shift = requireShift()
    return apiRequest<InvoiceRecord[]>(`invoice/shift/${shift.shiftId}`)
  },
  findByCode(code: string) {
    return apiRequest<InvoiceRecord & { items: InvoiceLine[] }>(`invoice/${encodeURIComponent(code)}`)
  },
  async create(input: CreateInvoiceInput) {
    if (input.items.length === 0) throw new Error('Hóa đơn phải có ít nhất một sản phẩm.')
    const session = posAuthStore.getSession()
    const shift = requireShift()
    if (!session) throw new Error('Phiên POS đã hết hạn. Vui lòng đăng nhập lại.')

    return apiRequest<InvoiceRecord & { items: unknown[] }>('order', {
      method: 'POST',
      body: JSON.stringify({
        branchId: session.employee.branchId,
        employeeId: session.employee.employeeId,
        shiftId: shift.shiftId,
        customerId: input.customerId,
        paymentMethod: input.payment === 'cash' ? 'CASH' : 'bankTransfer',
        cashReceived: input.payment === 'cash' ? input.cashReceived : 0,
        voucherCode: input.voucherCode,
        items: input.items,
      }),
    })
  },
}
