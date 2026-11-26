import { apiRequest } from './client'

export type ToppingRecord = {
  toppingId: number
  toppingCode: string
  toppingName: string
  price: number | string
  itemType: 'INGREDIENT' | 'semiProduct'
  standardQuantity: number | string
  isActive: boolean
}

export const topping = {
  findAll() {
    return apiRequest<ToppingRecord[]>('topping')
  },
}
