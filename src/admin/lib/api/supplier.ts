import { apiRequest } from './client'

export type SupplierRecord = {
  supplierId: number
  supplierCode: string
  supplierName: string
  phoneNumber: string | null
  contactPerson: string | null
  email: string | null
  bankAccountNumber: string | null
  bankName: string | null
  address: string | null
}

export type SupplierInput = {
  supplierCode: string
  supplierName: string
  phoneNumber?: string
  contactPerson?: string
  email?: string
  address?: string
}

export const supplier = {
  findAll() {
    return apiRequest<SupplierRecord[]>('catalog/suppliers')
  },

  findById(id: number) {
    return apiRequest<SupplierRecord>(`catalog/suppliers/${id}`)
  },

  create(input: SupplierInput) {
    return apiRequest<SupplierRecord>('catalog/suppliers', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: number, patch: Partial<SupplierInput>) {
    return apiRequest<SupplierRecord>(`catalog/suppliers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
  },

  delete(id: number) {
    return apiRequest<SupplierRecord>(`catalog/suppliers/${id}`, { method: 'DELETE' })
  },
}
