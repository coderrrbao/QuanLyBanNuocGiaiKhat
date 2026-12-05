import { apiRequest } from './client'

export type ToppingRecord = {
  toppingId: number
  toppingCode: string
  toppingName: string
  price: number | string
  imageUrl: string | null
  itemType: 'semiProduct' | 'INGREDIENT'
  semiProductId: number | null
  ingredientId: number | null
  standardQuantity: number | string
  isActive: boolean
}

export type ToppingInput = Omit<ToppingRecord, 'toppingId' | 'toppingName'> & {
  name: string
  price: number
  standardQuantity: number
}

export type ToppingSource = {
  id: number
  name: string
  unit: string
  itemType: ToppingRecord['itemType']
}

export const topping = {
  findAll() {
    return apiRequest<ToppingRecord[]>('topping')
  },

  findByCode(code: string) {
    return apiRequest<ToppingRecord>(`topping/${encodeURIComponent(code)}`)
  },

  async findSources(): Promise<ToppingSource[]> {
    const [ingredients, semiProducts] = await Promise.all([
      apiRequest<{ ingredientId: number; ingredientName: string; unit: string }[]>('catalog/ingredients'),
      apiRequest<{ semiProductId: number; semiProductName: string; outputUnit: string }[]>('product/resources/semi-products'),
    ])
    return [
      ...ingredients.map(item => ({
        id: item.ingredientId,
        name: item.ingredientName,
        unit: item.unit,
        itemType: 'INGREDIENT' as const,
      })),
      ...semiProducts.map(item => ({
        id: item.semiProductId,
        name: item.semiProductName,
        unit: item.outputUnit,
        itemType: 'semiProduct' as const,
      })),
    ]
  },

  create(input: ToppingInput) {
    return apiRequest<ToppingRecord>('topping', {
      method: 'POST',
      body: JSON.stringify(input),
      notifyError: false,
    })
  },

  updateByCode(code: string, patch: Partial<ToppingInput>) {
    const { toppingCode: _ignored, ...update } = patch
    return apiRequest<ToppingRecord>(`topping/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(update),
    })
  },

  deleteByCode(code: string) {
    return apiRequest<Pick<ToppingRecord, 'toppingId' | 'toppingCode' | 'toppingName' | 'isActive'> & { deletedAt: string }>(
      `topping/${encodeURIComponent(code)}`,
      { method: 'DELETE' },
    )
  },
}
