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
    return apiRequest<MembershipTier[]>('membership-tiers', { notifyError: false })
  },

  create(input: CreateMembershipTierInput) {
    return apiRequest<MembershipTier>('membership-tiers', {
      method: 'POST',
      body: JSON.stringify(input),
      notifyError: false,
    })
  },

  update(code: string, input: UpdateMembershipTierInput) {
    return apiRequest<MembershipTier>(`membership-tiers/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(input),
      notifyError: false,
    })
  },

  delete(code: string) {
    return apiRequest<{ tierId: number; tierCode: string; tierName: string; deletedAt: string }>(
      `membership-tiers/${encodeURIComponent(code)}`,
      { method: 'DELETE', notifyError: false },
    )
  },
}
