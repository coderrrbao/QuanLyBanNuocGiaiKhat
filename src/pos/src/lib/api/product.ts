import { apiRequest } from './client'

export type ProductRecord = {
  productId: number
  productCode: string
  productName: string
  categoryId: number | null
  categoryName: string | null
  price: number | string
  productType: string
  imageUrl: string | null
  volume: number | null
  unit: string
  processingStatus: string
}

export type ProductSizeRecord = {
  sizeId: number
  productId: number
  sizeName: string
  sizeCode: string
  extraPrice: number | string
  ingredientPercentage: number | string
}

export type AllowedToppingRecord = {
  productId: number
  toppingId: number
}

export const product = {
  findAll() {
    return apiRequest<ProductRecord[]>('product')
  },
  findById(id: number) {
    return apiRequest<ProductRecord>(`product/id/${id}`)
  },
  findSizes() {
    return apiRequest<ProductSizeRecord[]>('product/resources/sizes')
  },
  findAllowedToppings() {
    return apiRequest<AllowedToppingRecord[]>('product/resources/allowed-toppings')
  },
}
