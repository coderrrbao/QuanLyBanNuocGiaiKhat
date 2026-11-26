import { apiRequest } from './client'

export type WorkShiftRecord = {
  shiftId: number
  shiftCode: string
  branchId: number
  branchName: string
  employeeId: number | null
  employeeName: string | null
  openTime: string
  closeTime: string | null
  initialBalance: number | string
  actualBalance: number | string
  differenceAmount: number | string
  differenceStatus: 'NONE' | 'PENDING' | 'deductSalary' | 'storeExpense' | 'refundCustomer'
  totalCashSales: number | string
  totalBankTurnover: number | string
  totalWalletTurnover: number | string
  totalExpensePaidFromTill: number | string
  orderCount: number
  revenue: number | string
  expectedCash: number | string
  shiftStatus: 'open' | 'closed' | 'forceClosed'
  note: string | null
}

export const workShift = {
  findAll(query: { branchId?: number; fromDate?: string; toDate?: string; shiftStatus?: string } = {}) {
    const params = new URLSearchParams()
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) params.set(key, String(value))
    })
    const search = params.toString()
    return apiRequest<WorkShiftRecord[]>(`shift/work${search ? `?${search}` : ''}`)
  },
  close(id: number, actualCash: number, note?: string) {
    return apiRequest<WorkShiftRecord>(`shift/work/${id}/close`, {
      method: 'POST',
      body: JSON.stringify({ actualCash, note }),
    })
  },
  resolveDifference(id: number, differenceStatus: 'NONE' | 'deductSalary' | 'storeExpense' | 'refundCustomer') {
    return apiRequest<{ shiftId: number; differenceStatus: string }>(`shift/work/${id}/difference`, {
      method: 'PATCH',
      body: JSON.stringify({ differenceStatus }),
    })
  },
}
