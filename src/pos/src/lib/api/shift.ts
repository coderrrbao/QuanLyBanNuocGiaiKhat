import { posAuthStore, type PosShiftSession } from '../auth-store'
import { apiRequest } from './client'

export type ShiftSummary = {
  shiftId: number
  shiftCode: string
  branchId: number
  employeeId: number
  openTime: string
  initialBalance: number | string
  actualBalance: number | string | null
  revenue: number | string
  cash: number | string
  bankTurnover: number | string
  orderCount: number
  expectedCash: number | string
  shiftStatus: 'open' | 'closed' | 'forceClosed'
}

function sessionEmployee() {
  const employee = posAuthStore.getSession()?.employee
  if (!employee) throw new Error('Phiên POS đã hết hạn. Vui lòng đăng nhập lại.')
  return employee
}

export const shift = {
  getCurrentSummary() {
    const employee = sessionEmployee()
    return apiRequest<ShiftSummary>(
      `shift/work/current-summary?branchId=${employee.branchId}&employeeId=${employee.employeeId}`,
    )
  },
  setCurrentShift(summary: ShiftSummary) {
    const session = posAuthStore.getSession()
    if (!session) throw new Error('Phiên POS đã hết hạn. Vui lòng đăng nhập lại.')
    posAuthStore.setSession({
      ...session,
      shift: {
        shiftId: summary.shiftId,
        shiftCode: summary.shiftCode,
        branchId: summary.branchId,
        employeeId: summary.employeeId,
        openTime: summary.openTime,
        initialBalance: Number(summary.initialBalance),
        shiftStatus: 'open',
      },
    })
  },
  async openCurrentShift(input: { initialBalance: number; note?: string }) {
    const employee = sessionEmployee()
    const result = await apiRequest<PosShiftSession>('shift/work', {
      method: 'POST',
      body: JSON.stringify({
        branchId: employee.branchId,
        employeeId: employee.employeeId,
        initialBalance: input.initialBalance,
        note: input.note,
      }),
    })
    const session = posAuthStore.getSession()
    if (session) posAuthStore.setSession({ ...session, shift: result })
    return result
  },
  async closeCurrentShift(input: { actualCash: number; explanation?: string }) {
    const shift = posAuthStore.getSession()?.shift
    if (!shift) throw new Error('Chưa có ca làm việc đang mở.')
    if (!Number.isFinite(input.actualCash) || input.actualCash < 0) {
      throw new RangeError('Tiền mặt kiểm đếm phải là số không âm.')
    }
    const result = await apiRequest<ShiftSummary>(`shift/work/${shift.shiftId}/close`, {
      method: 'POST',
      body: JSON.stringify({ actualCash: input.actualCash, note: input.explanation?.trim() || undefined }),
    })
    const session = posAuthStore.getSession()
    if (session) {
      const { shift: _closedShift, ...employeeSession } = session
      posAuthStore.setSession(employeeSession)
    }
    return result
  },
}
