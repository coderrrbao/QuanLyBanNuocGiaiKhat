import { apiRequest } from './client'

export type PromotionRecord = {
  promotionId: number
  promotionCode: string
  promotionName: string
  promotionType: 'AUTO' | 'VOUCHER'
  voucherCode: string | null
  categoryId: number | null
  productId: number | null
  branchId: number | null
  discountPercentage: number
  startDate: string
  endDate: string
  createdAt?: string
  updatedAt?: string
  deletedAt?: string | null
}

export type CreatePromotionInput = {
  promotionCode: string
  promotionName: string
  promotionType?: 'AUTO' | 'VOUCHER'
  voucherCode?: string | null
  categoryId?: number | null
  productId?: number | null
  branchId?: number | null
  discountPercentage: number
  startDate: string
  endDate: string
}

export type UpdatePromotionInput = Partial<Omit<CreatePromotionInput, 'promotionCode'>>

export const promotion = {
  findAll() {
    return apiRequest<PromotionRecord[]>('promotion')
  },
  getById(id: number) {
    return apiRequest<PromotionRecord>(`promotion/id/${id}`)
  },
  getByCode(code: string) {
    return apiRequest<PromotionRecord>(`promotion/${encodeURIComponent(code)}`)
  },
  verifyVoucher(voucherCode: string) {
    return apiRequest<PromotionRecord>(`promotion/voucher/${encodeURIComponent(voucherCode)}`)
  },
  create(input: CreatePromotionInput) {
    return apiRequest<PromotionRecord>('promotion', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  updateByCode(code: string, patch: UpdatePromotionInput) {
    return apiRequest<PromotionRecord>(`promotion/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    })
  },
  deleteByCode(code: string) {
    return apiRequest<Pick<PromotionRecord, 'promotionId' | 'promotionCode' | 'promotionName'> & { deletedAt: string }>(
      `promotion/${encodeURIComponent(code)}`,
      { method: 'DELETE' },
    )
  },
}