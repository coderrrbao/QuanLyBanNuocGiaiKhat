import { posAuthStore } from '../auth-store'
import { ApiError, apiRequest } from './client'

export type VerifiedVoucher = {
  valid: true
  code: string
  type: 'percent'
  value: number
  label: string
  promotionId: number
  categoryId: number | null
  productId: number | null
}

export const promotion = {
  async verifyVoucher(code: string) {
    const normalizedCode = code.trim().toUpperCase()
    try {
      const branchId = posAuthStore.getSession()?.employee.branchId
      const voucher = await apiRequest<{
        promotionId: number
        promotionName: string
        voucherCode: string
        discountPercentage: number | string
        categoryId: number | null
        productId: number | null
      }>(`promotion/voucher/${encodeURIComponent(normalizedCode)}?branchId=${branchId}`)
      return {
        valid: true as const,
        code: voucher.voucherCode,
        type: 'percent' as const,
        value: Number(voucher.discountPercentage),
        label: voucher.promotionName,
        promotionId: voucher.promotionId,
        categoryId: voucher.categoryId,
        productId: voucher.productId,
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return { valid: false as const, code: normalizedCode, message: 'Mã khuyến mãi không hợp lệ.' }
      }
      throw error
    }
  },
}
