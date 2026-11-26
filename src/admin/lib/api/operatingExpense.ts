import { apiRequest } from './client'

export type ExpenseApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export type ExpenseCategory =
  | 'RENT'
  | 'ELECTRICITY'
  | 'WATER'
  | 'INTERNET'
  | 'MARKETING'
  | 'MAINTENANCE'
  | 'lossWaste'
  | 'ownerWithdrawal'
  | 'OTHER'

export type OperatingExpenseRecord = {
  expenseId: number
  expenseCode: string
  branchId: number
  branchName: string
  shiftId: number | null
  shiftCode: string | null
  shiftStatus: string | null
  paidById: number | null
  paidByName: string | null
  expenseCategory: ExpenseCategory
  title: string
  expenseDate: string
  amount: number | string
  paymentMethod: 'CASH' | 'bankTransfer'
  isDeductedFromShiftTill: boolean
  note: string | null
  approvalStatus: ExpenseApprovalStatus
  createdById: number | null
  createdByName: string | null
  reviewedById: number | null
  reviewedByName: string | null
  reviewedAt: string | null
  rejectionReason: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export type OperatingExpenseInput = {
  branchId: number
  shiftId: number | null
  paidById: number | null
  expenseCategory: ExpenseCategory
  title: string
  expenseDate: string
  amount: number
  paymentMethod: 'CASH' | 'bankTransfer'
  isDeductedFromShiftTill: boolean
  note: string | null
}

export type OperatingExpenseOptions = {
  branches: { branchId: number; branchName: string }[]
  employees: { employeeId: number; branchId: number; fullName: string }[]
  openShifts: {
    shiftId: number
    shiftCode: string
    branchId: number
    employeeName: string | null
  }[]
}

export type OperatingExpenseQuery = {
  branchId?: number
  fromDate?: string
  toDate?: string
  approvalStatus?: ExpenseApprovalStatus
  expenseCategory?: ExpenseCategory
  paymentMethod?: 'CASH' | 'bankTransfer'
  includeDeleted?: boolean
}

function toQueryString(query: OperatingExpenseQuery) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value))
  })
  const search = params.toString()
  return search ? `?${search}` : ''
}

export const operatingExpense = {
  findOptions() {
    return apiRequest<OperatingExpenseOptions>('operating-expenses/options')
  },

  findAll(query: OperatingExpenseQuery = {}) {
    return apiRequest<OperatingExpenseRecord[]>(`operating-expenses${toQueryString(query)}`)
  },

  findById(id: number) {
    return apiRequest<OperatingExpenseRecord>(`operating-expenses/${id}`)
  },

  create(input: OperatingExpenseInput) {
    return apiRequest<OperatingExpenseRecord>('operating-expenses', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: number, input: OperatingExpenseInput) {
    return apiRequest<OperatingExpenseRecord>(`operating-expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    })
  },

  approve(id: number) {
    return apiRequest<OperatingExpenseRecord>(`operating-expenses/${id}/approve`, { method: 'PATCH' })
  },

  reject(id: number, reason: string) {
    return apiRequest<OperatingExpenseRecord>(`operating-expenses/${id}/reject`, {
      method: 'PATCH',
      body: JSON.stringify({ reason }),
    })
  },

  remove(id: number) {
    return apiRequest<{ expenseId: number; deletedAt: string }>(`operating-expenses/${id}`, {
      method: 'DELETE',
    })
  },

  restore(id: number) {
    return apiRequest<OperatingExpenseRecord>(`operating-expenses/${id}/restore`, { method: 'PATCH' })
  },
}
