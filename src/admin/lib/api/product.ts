import { apiRequest } from './client'

export type ProductRecord = {
  productId: number
  productCode: string
  productName: string
  categoryId: number | null
  price: number | string
  productType: 'packaged' | 'processed'
  imageUrl: string | null
  volume: number | null
  unit: string
  processingStatus: 'active' | 'hidden'
}

export type ProductInput = {
  productCode: string
  name: string
  categoryId?: number | null
  price: number
  type: 'packaged' | 'processed'
  imageUrl?: string
  volume?: number | null
  unit: string
  processingStatus: 'active' | 'hidden'
}

export const product = {
  findAll() {
    return apiRequest<ProductRecord[]>('product')
  },

  findById(id: number) {
    return apiRequest<ProductRecord>(`product/id/${id}`)
  },

  findByCode(code: string) {
    return apiRequest<ProductRecord>(`product/${encodeURIComponent(code)}`)
  },

  create(input: ProductInput) {
    return apiRequest<ProductRecord>('product', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateByCode(code: string, patch: Partial<ProductInput>) {
    const { productCode: _ignored, ...update } = patch
    return apiRequest<ProductRecord>(`product/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(update),
    })
  },

  deleteByCode(code: string) {
    return apiRequest<ProductRecord>(`product/${encodeURIComponent(code)}`, { method: 'DELETE' })
  },
}
