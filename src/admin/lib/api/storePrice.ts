import { branchProductPrices } from './resource'

export type StorePriceInput = {
  branchId: number
  productId: number
  customPrice: number
}

export const storePrice = {
  async findAll(query: { storeId?: number; productId?: number } = {}) {
    const records = await branchProductPrices.findAll()
    return records.filter(record =>
      (query.storeId === undefined || record.branchId === query.storeId)
      && (query.productId === undefined || record.productId === query.productId),
    )
  },

  async findByStoreAndProduct(storeId: number, productId: number) {
    const record = (await this.findAll({ storeId, productId }))[0]
    if (!record) throw new Error(`Chưa có giá riêng cho cửa hàng '${storeId}' và sản phẩm '${productId}'.`)
    return record
  },

  async setPrice(storeId: number, productId: number, price: number) {
    if (!Number.isFinite(price) || price < 0) throw new RangeError('Giá bán phải là số không âm.')
    const existing = (await this.findAll({ storeId, productId }))[0]
    const input: StorePriceInput = { branchId: storeId, productId, customPrice: price }
    return existing
      ? branchProductPrices.update(existing.branchPriceId, input)
      : branchProductPrices.create(input)
  },

  async deleteByStoreAndProduct(storeId: number, productId: number) {
    const existing = await this.findByStoreAndProduct(storeId, productId)
    return branchProductPrices.delete(existing.branchPriceId)
  },
}
