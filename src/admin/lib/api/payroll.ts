import { apiRequest } from './client'

export type PayrollRecord = {
  employeeId: number
  employeeCode: string
  employeeName: string
  branchName: string | null
  hourlyWage: number | string | null
  shiftCount: number
  scheduledHours: number | string
  totalPay: number | string | null
}

export const payroll = {
  findMonthly(month: string) {
    return apiRequest<PayrollRecord[]>(`payroll?month=${encodeURIComponent(month)}`)
  },
}
