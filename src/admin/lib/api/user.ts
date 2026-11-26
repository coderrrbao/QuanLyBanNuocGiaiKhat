import { apiRequest } from './client'

export type UserRecord = {
  userId: number
  username: string
  displayName: string | null
  employeeId: number | null
  employeeCode: string | null
  employeeName: string | null
  branchId: number | null
  branchName: string | null
  roleId: number
  roleCode: string
  roleName: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type CreateUserInput = {
  username: string
  pinCode: string
  roleId: number
  employeeId?: number | null
  displayName?: string
  isActive?: boolean
}

export type UpdateUserInput = Partial<Omit<CreateUserInput, 'pinCode'>> & {
  pinCode?: string
}

export type AuditLogRecord = {
  logId: number
  branchId: number | null
  branchName: string | null
  branchCode: string | null
  employeeId: number | null
  employeeCode: string | null
  employeeName: string
  actionType: string
  riskLevel: 'INFO' | 'WARNING' | 'DANGER'
  entityName: string | null
  recordId: string | null
  description: string
  metadataJson: Record<string, unknown> | null
  verificationStatus: 'UNVERIFIED' | 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED'
  createdAt: string
}

export const user = {
  findAuditLogs(branchId?: number) {
    const query = branchId === undefined ? '' : `?branchId=${branchId}`
    return apiRequest<AuditLogRecord[]>(`user/audit/logs${query}`)
  },
  updateAuditLogStatus(logId: number, status: 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED', employeeId?: number) {
    return apiRequest<{ logId: number }>(`user/audit/logs/${logId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, employeeId }),
    })
  },
  findAll() {
    return apiRequest<UserRecord[]>('user')
  },

  create(input: CreateUserInput) {
    return apiRequest<UserRecord>('user', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: number, patch: UpdateUserInput) {
    return apiRequest<UserRecord>(`user/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
  },

  delete(id: number) {
    return apiRequest<{ userId: number }>(`user/${id}`, { method: 'DELETE' })
  },
}
