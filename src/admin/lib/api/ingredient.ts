import { apiRequest } from './client'

export type IngredientRecord = {
  ingredientId: number
  ingredientCode: string
  ingredientName: string
  unit: string
  defaultUnitCost: number | string
  lossTolerancePercentage: number | string
}

export type IngredientInput = Omit<IngredientRecord, 'ingredientId'>

export const ingredient = {
  findAll() {
    return apiRequest<IngredientRecord[]>('catalog/ingredients')
  },
  findById(id: number) {
    return apiRequest<IngredientRecord>(`catalog/ingredients/${id}`)
  },
  create(input: IngredientInput) {
    return apiRequest<IngredientRecord>('catalog/ingredients', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  update(id: number, patch: Partial<IngredientInput>) {
    return apiRequest<IngredientRecord>(`catalog/ingredients/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
  },
  delete(id: number) {
    return apiRequest<IngredientRecord>(`catalog/ingredients/${id}`, { method: 'DELETE' })
  },
}
