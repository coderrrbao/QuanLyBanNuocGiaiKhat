import { apiRequest } from './client'

export type MembershipTier = {
  tierId: number
  tierCode: string
  tierName: string
  discountPercentage: number | string
  minSpendingRequired: number | string
  createdAt: string
  updatedAt: string
}

export type CreateMembershipTierInput = {
  tierCode: string
  name: string
  discountPercentage: number
  minSpendingRequired: number
}

export type UpdateMembershipTierInput = {
  name?: string
  discountPercentage?: number
  minSpendingRequired?: number
}

export const membershipTier = {
  findAll() {
    return apiRequest<MembershipTier[]>('membership-tiers')
  },

  create(input: CreateMembershipTierInput) {
    return apiRequest<MembershipTier>('membership-tiers', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(code: string, input: UpdateMembershipTierInput) {
    return apiRequest<MembershipTier>(`membership-tiers/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    })
  },

  delete(code: string) {
    return apiRequest<{ tierId: number; tierCode: string; tierName: string; deletedAt: string }>(
      `membership-tiers/${encodeURIComponent(code)}`,
      { method: 'DELETE' },
    )
  },
}
