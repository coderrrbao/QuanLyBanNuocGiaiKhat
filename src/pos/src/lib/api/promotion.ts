import { apiRequest } from './client'

export type PosVoucher = {
  code: string
  type: 'percent'
  value: number
  label: string
  promotionId: number
  categoryId: number | null
  productId: number | null
  startDate: string
  endDate: string
}

type PosVoucherResponse = {
  promotionId: number
  promotionName: string
  voucherCode: string
  discountPercentage: number | string
  categoryId: number | null
  productId: number | null
  startDate: string
  endDate: string
}

function mapVoucher(voucher: PosVoucherResponse): PosVoucher {
  return {
    code: voucher.voucherCode,
    type: 'percent',
    value: Number(voucher.discountPercentage),
    label: voucher.promotionName,
    promotionId: voucher.promotionId,
    categoryId: voucher.categoryId,
    productId: voucher.productId,
    startDate: voucher.startDate,
    endDate: voucher.endDate,
  }
}

function voucherRequestBody(customerId: number, productIds: number[]) {
  return {
    customerId,
    items: productIds.map(productId => ({ productId })),
  }
}

export const promotion = {
  async findEligibleVouchers(customerId: number, productIds: number[]) {
    const vouchers = await apiRequest<PosVoucherResponse[]>('promotion/pos-vouchers/eligible', {
      method: 'POST',
      body: JSON.stringify(voucherRequestBody(customerId, productIds)),
    })
    return vouchers.map(mapVoucher)
  },
  async validateVoucher(customerId: number, code: string, productIds: number[]) {
    const voucher = await apiRequest<PosVoucherResponse>('promotion/pos-vouchers/validate', {
      method: 'POST',
      body: JSON.stringify({
        ...voucherRequestBody(customerId, productIds),
        voucherCode: code,
      }),
    })
    return mapVoucher(voucher)
  },
}
