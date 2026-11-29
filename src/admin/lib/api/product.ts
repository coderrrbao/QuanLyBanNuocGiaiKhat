import { authStore } from '../auth-store'
import { apiRequest, API_BASE_URL } from './client'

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
  async uploadImage(file: File) {
    const formData = new FormData()
    formData.append('image', file)
    const token = authStore.getToken()
    let response: Response
    try {
      response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/product/upload-image`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
        cache: 'no-store',
      })
    } catch {
      const message = 'Không thể kết nối máy chủ để tải ảnh.'
      window.dispatchEvent(new CustomEvent('app:api-error', { detail: { message, data: null } }))
      throw new Error(message)
    }
    const data = await response.json().catch(() => null) as { imageUrl?: string; message?: string } | null
    if (!response.ok) {
      const message = data?.message || 'Không tải được ảnh.'
      window.dispatchEvent(new CustomEvent('app:api-error', { detail: { message, data } }))
      throw new Error(message)
    }
    if (!data?.imageUrl) throw new Error('Máy chủ không trả về đường dẫn ảnh.')
    return data.imageUrl
  },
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
