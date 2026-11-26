import { apiRequest } from './client'

export type RoleRecord = {
  roleId: number
  roleCode: string
  roleName: string
  allowedPlatform: 'ADMIN' | 'POS'
}

export const role = {
  findAll() {
    return apiRequest<RoleRecord[]>('role')
  },
}
