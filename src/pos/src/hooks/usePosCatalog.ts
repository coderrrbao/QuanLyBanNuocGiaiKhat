import { useEffect, useState } from 'react'
import { product, topping } from '../lib/api'

type ProductSize = {
  id: number
  name: string
  extraPrice: number
  ingredientPercentage: number
}

type Drink = {
  id: number
  name: string
  price: number
  category: string
  categoryId: number | null
  img: string
  sizes: ProductSize[]
}

type ToppingOption = {
  id: number
  name: string
  price: number
}

export function usePosCatalog() {
  const [drinks, setDrinks] = useState<Drink[]>([])
  const [toppingOptions, setToppingOptions] = useState<ToppingOption[]>([])
  const [allowedToppings, setAllowedToppings] = useState<Record<number, number[]>>({})
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      product.findAll(),
      product.findSizes(),
      product.findAllowedToppings(),
      topping.findAll(),
    ])
      .then(([products, sizes, allowed, toppings]) => {
        if (!active) return
        const sizesByProduct = new Map<number, ProductSize[]>()
        for (const size of sizes) {
          const records = sizesByProduct.get(size.productId) ?? []
          records.push({
            id: size.sizeId,
            name: size.sizeName,
            extraPrice: Number(size.extraPrice),
            ingredientPercentage: Number(size.ingredientPercentage),
          })
          sizesByProduct.set(size.productId, records)
        }
        const allowedByProduct: Record<number, number[]> = {}
        for (const row of allowed) {
          allowedByProduct[row.productId] = [...(allowedByProduct[row.productId] ?? []), row.toppingId]
        }
        setAllowedToppings(allowedByProduct)
        setDrinks(products
          .filter(row => row.processingStatus === 'active')
          .map(row => ({
            id: row.productId,
            name: row.productName,
            price: Number(row.price),
            category: row.categoryName ?? 'Khác',
            categoryId: row.categoryId,
            img: row.imageUrl ?? '',
            sizes: sizesByProduct.get(row.productId) ?? [],
          })))
        setToppingOptions(toppings
          .filter(row => row.isActive)
          .map(row => ({
            id: row.toppingId,
            name: row.toppingName,
            price: Number(row.price),
          })))
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu bán hàng.')
      })
    return () => { active = false }
  }, [])

  return { drinks, toppingOptions, allowedToppings, error }
}
