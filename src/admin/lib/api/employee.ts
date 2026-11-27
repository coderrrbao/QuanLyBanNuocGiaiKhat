import { apiRequest } from './client'

export type EmployeeRecord = {
  employeeId: number
  employeeCode: string
  roleId: number | null
  branchId: number | null
  fullName: string
  hourlyWage: number | string | null
  gender: 'male' | 'female' | 'other' | null
  dob: string | null
  phoneNumber: string
  imageUrl: string | null
  createdAt: string
}

export type CreateEmployeeInput = {
  employeeCode: string
  fullName: string
  phoneNumber: string
  pinCode: string
  roleId: number
  branchId: number | null
  hourlyWage?: number | null
  gender: EmployeeRecord['gender']
  dob: string | null
  imageUrl?: string | null
}

export type UpdateEmployeeInput = Partial<
  Pick<EmployeeRecord, 'fullName' | 'roleId' | 'branchId' | 'gender' | 'dob' | 'phoneNumber'>
> & { imageUrl?: string | null; pinCode?: string; hourlyWage?: number | null }

export const employee = {
  findAll() {
    return apiRequest<EmployeeRecord[]>('employee')
  },

  findByCode(code: string) {
    return apiRequest<EmployeeRecord>(`employee/${encodeURIComponent(code)}`)
  },

  create(input: CreateEmployeeInput) {
    return apiRequest<EmployeeRecord>('employee', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateByCode(code: string, patch: UpdateEmployeeInput) {
    return apiRequest<EmployeeRecord>(`employee/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    })
  },

  deleteByCode(code: string) {
    return apiRequest<Pick<EmployeeRecord, 'employeeId' | 'employeeCode' | 'fullName' | 'phoneNumber'> & { deletedAt: string }>(
      `employee/${encodeURIComponent(code)}`,
      { method: 'DELETE' },
    )
  },
}
