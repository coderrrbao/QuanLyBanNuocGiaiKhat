import { apiRequest } from './client'

export type PosCustomer = {
  customerId: number
  customerCode: string
  phoneNumber: string
  fullName: string | null
  totalSpent: number | string
  tierId: number | null
  tierName?: string | null
  discountPercentage?: number | string | null
}

export const customer = {
  findByPhone(phone: string) {
    return apiRequest<PosCustomer>('customer/pos-lookup', {
      method: 'POST',
      body: JSON.stringify({ phoneNumber: phone }),
    })
  },
}
