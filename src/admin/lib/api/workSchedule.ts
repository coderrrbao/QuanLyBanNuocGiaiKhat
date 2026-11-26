import { apiRequest } from './client'

export type ShiftScheduleStatus = 'assigned' | 'completed' | 'absent' | 'cancelled'

export type ShiftScheduleRecord = {
  scheduleId: number
  scheduleCode: string
  branchId: number
  branchName: string
  employeeId: number
  employeeCode: string
  employeeName: string
  workDate: string
  shiftName: string
  assignedRole: string
  startTime: string
  endTime: string
  scheduleStatus: ShiftScheduleStatus
  note: string | null
  createdAt: string
  updatedAt: string
}

export type ShiftScheduleQuery = {
  branchId?: number
  employeeId?: number
  fromDate?: string
  toDate?: string
  scheduleStatus?: ShiftScheduleStatus
}

export type CreateShiftScheduleInput = {
  branchId: number
  employeeId: number
  workDate: string
  shiftName: string
  assignedRole: string
  startTime: string
  endTime: string
  note?: string | null
}

export type UpdateShiftScheduleInput = Partial<CreateShiftScheduleInput> & {
  scheduleStatus?: ShiftScheduleStatus
}

function toQueryString(query: ShiftScheduleQuery) {
  const params = new URLSearchParams()
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined) params.set(key, String(value))
  })
  const search = params.toString()
  return search ? `?${search}` : ''
}

export const workSchedule = {
  findAll(query: ShiftScheduleQuery = {}) {
    return apiRequest<ShiftScheduleRecord[]>(`shift/schedule${toQueryString(query)}`)
  },

  findById(id: number) {
    return apiRequest<ShiftScheduleRecord>(`shift/schedule/${id}`)
  },

  findByEmployee(employeeId: number) {
    return apiRequest<ShiftScheduleRecord[]>(`shift/schedule/employee/${employeeId}`)
  },

  create(input: CreateShiftScheduleInput) {
    return apiRequest<ShiftScheduleRecord>('shift/schedule', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: number, patch: UpdateShiftScheduleInput) {
    return apiRequest<ShiftScheduleRecord>(`shift/schedule/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    })
  },

  delete(id: number) {
    return apiRequest<Pick<ShiftScheduleRecord, 'scheduleId' | 'scheduleCode' | 'scheduleStatus'>>(`shift/schedule/${id}`, {
      method: 'DELETE',
    })
  },
}
