import { apiRequest } from './client'

export type AdminLoginResponse = {
  token: string
  admin: {
    userId: number
    username: string
    displayName: string
    employeeId: number | null
    employeeCode: string | null
    branchId: number | null
    branchName: string | null
    roleCode: string
  }
}

export const auth = {
  login(identifier: string, pinCode: string) {
    return apiRequest<AdminLoginResponse>('auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, pinCode }),
    })
  },
}
