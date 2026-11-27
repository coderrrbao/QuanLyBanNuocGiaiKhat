import { useEffect, useMemo, useState } from 'react'
import { apiRequest, product } from '../lib/api'

interface RecipeRecord {
  recipeId: number
  targetType: 'PRODUCT' | 'semiProduct'
  productId: number | null
  note: string | null
  isActive: boolean
}

interface RecipeDetailRecord {
  recipeDetailId: number
  recipeId: number
  componentType: 'INGREDIENT' | 'semiProduct'
  componentName: string | null
  componentUnit: string | null
  quantity: number | string
  lossPercentage: number | string
  isOptional: boolean
}

interface ProductSize {
  sizeId: number
  productId: number
  sizeName: string
  ingredientPercentage: number | string
}

interface RecipeProduct {
  productId: number
  productName: string
  categoryName: string | null
  productType: string
  processingStatus: string
}

interface Props {
  onBack: () => void
}

function amount(value: number) {
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

export default function RecipeView({ onBack }: Props) {
  const [products, setProducts] = useState<RecipeProduct[]>([])
  const [recipes, setRecipes] = useState<RecipeRecord[]>([])
  const [details, setDetails] = useState<RecipeDetailRecord[]>([])
  const [sizes, setSizes] = useState<ProductSize[]>([])
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      product.findAll(),
      product.findSizes(),
      apiRequest<RecipeRecord[]>('product/resources/recipes'),
      apiRequest<RecipeDetailRecord[]>('product/resources/recipe-details'),
    ])
      .then(([productRows, sizeRows, recipeRows, detailRows]) => {
        if (!active) return
        const activeProducts = productRows.filter(
          row => row.processingStatus === 'active' && row.productType === 'processed',
        )
        setProducts(activeProducts)
        setSizes(sizeRows)
        setRecipes(recipeRows.filter(row => row.isActive && row.targetType === 'PRODUCT'))
        setDetails(detailRows)
        setSelectedProductId(current => current ?? activeProducts[0]?.productId ?? null)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được công thức pha chế.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi')
    return products.filter(item => !query || item.productName.toLocaleLowerCase('vi').includes(query))
  }, [products, search])

  const selectedProduct = products.find(item => item.productId === selectedProductId) ?? null
  const selectedRecipe = recipes.find(item => item.productId === selectedProductId) ?? null
  const productSizes = sizes.filter(item => item.productId === selectedProductId)
  const selectedSize = productSizes.find(item => item.sizeId === selectedSizeId) ?? productSizes[0]
  const multiplier = Number(selectedSize?.ingredientPercentage ?? 100) / 100
  const recipeDetails = selectedRecipe
    ? details.filter(detail => detail.recipeId === selectedRecipe.recipeId)
    : []

  const selectProduct = (id: number) => {
    setSelectedProductId(id)
    setSelectedSizeId(null)
  }

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--background)' }}>
      <header className="flex shrink-0 items-center gap-4 px-5 py-4"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button type="button" onClick={onBack} className="rounded-lg px-3 py-2 text-sm font-bold"
          style={{ background: 'var(--muted)', color: 'var(--foreground)' }}>
          ← Quay lại
        </button>
        <div>
          <h1 className="m-0 text-lg font-black" style={{ color: 'var(--foreground)' }}>Công thức pha chế</h1>
          <p className="m-0 text-xs" style={{ color: 'var(--muted-foreground)' }}>Tra cứu định lượng món và thành phần theo size</p>
        </div>
      </header>

      {error && <div role="alert" className="mx-5 mt-4 rounded-lg px-4 py-3 text-sm"
        style={{ background: '#FEF2F2', color: '#B91C1C' }}>{error}</div>}

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-auto p-4 lg:grid-cols-[minmax(240px,320px)_1fr]">
        <section className="flex min-h-0 flex-col overflow-hidden rounded-xl border"
          style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          <div className="p-3">
            <input value={search} onChange={event => setSearch(event.target.value)}
              placeholder="Tìm món..." aria-label="Tìm món"
              className="w-full rounded-lg border px-3 py-2 text-sm"
              style={{ background: 'var(--background)', borderColor: 'var(--border)', color: 'var(--foreground)' }} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading ? <p className="p-4 text-sm" style={{ color: 'var(--muted-foreground)' }}>Đang tải danh sách món...</p>
              : filteredProducts.map(item => {
                const hasRecipe = recipes.some(recipe => recipe.productId === item.productId)
                const selected = selectedProductId === item.productId
                return (
                  <button type="button" key={item.productId} onClick={() => selectProduct(item.productId)}
                    className="flex w-full items-center justify-between gap-3 border-t px-4 py-3 text-left"
                    style={{
                      background: selected ? 'rgba(245,158,11,0.12)' : 'transparent',
                      borderColor: 'var(--border)',
                      color: 'var(--foreground)',
                    }}>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{item.productName}</span>
                      <span className="block text-xs" style={{ color: 'var(--muted-foreground)' }}>{item.categoryName ?? 'Chưa phân loại'}</span>
                    </span>
                    <span className="shrink-0 rounded-full px-2 py-1 text-[10px] font-bold"
                      style={{
                        background: hasRecipe ? '#DCFCE7' : '#F1F5F9',
                        color: hasRecipe ? '#15803D' : '#64748B',
                      }}>
                      {hasRecipe ? 'Có công thức' : 'Chưa có'}
                    </span>
                  </button>
                )
              })}
            {!loading && filteredProducts.length === 0 && (
              <p className="p-4 text-sm" style={{ color: 'var(--muted-foreground)' }}>Không tìm thấy món phù hợp.</p>
            )}
          </div>
        </section>

        <section className="min-h-0 overflow-y-auto rounded-xl border p-5"
          style={{ background: 'var(--card)', borderColor: 'var(--border)' }}>
          {!selectedProduct ? (
            <p className="text-sm" style={{ color: 'var(--muted-foreground)' }}>
              {loading ? 'Đang tải dữ liệu...' : 'Chưa có sản phẩm để tra cứu.'}
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="m-0 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--muted-foreground)' }}>
                    {selectedProduct.categoryName ?? 'Món pha chế'}
                  </p>
                  <h2 className="mb-1 mt-1 text-xl font-black" style={{ color: 'var(--foreground)' }}>{selectedProduct.productName}</h2>
                  {selectedRecipe?.note && <p className="m-0 text-sm" style={{ color: 'var(--muted-foreground)' }}>{selectedRecipe.note}</p>}
                </div>
                {productSizes.length > 0 && (
                  <label className="grid gap-1 text-xs font-bold" style={{ color: 'var(--muted-foreground)' }}>
                    Size
                    <select value={selectedSize?.sizeId ?? ''}
                      onChange={event => setSelectedSizeId(Number(event.target.value))}
                      className="rounded-lg border px-3 py-2 text-sm"
                      style={{ background: 'var(--background)', borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                      {productSizes.map(size => <option key={size.sizeId} value={size.sizeId}>{size.sizeName}</option>)}
                    </select>
                  </label>
                )}
              </div>

              {!selectedRecipe ? (
                <div className="mt-5 rounded-lg p-4 text-sm" style={{ background: '#FFF7ED', color: '#9A3412' }}>
                  Món này chưa có công thức đang hoạt động. Vui lòng liên hệ quản trị viên để cập nhật.
                </div>
              ) : recipeDetails.length === 0 ? (
                <div className="mt-5 rounded-lg p-4 text-sm" style={{ background: '#FFF7ED', color: '#9A3412' }}>
                  Công thức chưa có thành phần định lượng.
                </div>
              ) : (
                <div className="mt-5 overflow-hidden rounded-lg border" style={{ borderColor: 'var(--border)' }}>
                  <div className="grid grid-cols-[1fr_auto] gap-3 px-4 py-3 text-xs font-black uppercase"
                    style={{ background: 'var(--muted)', color: 'var(--muted-foreground)' }}>
                    <span>Thành phần</span><span className="text-right">Định lượng</span>
                  </div>
                  {recipeDetails.map(detail => (
                    <div key={detail.recipeDetailId}
                      className="grid grid-cols-[1fr_auto] items-center gap-3 border-t px-4 py-3"
                      style={{ borderColor: 'var(--border)', color: 'var(--foreground)' }}>
                      <div>
                        <div className="text-sm font-bold">{detail.componentName ?? 'Thành phần chưa đặt tên'}</div>
                        <div className="mt-0.5 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                          {detail.componentType === 'semiProduct' ? 'Bán thành phẩm' : 'Nguyên liệu'}
                          {detail.isOptional ? ' · Tùy chọn' : ''}
                          {Number(detail.lossPercentage) > 0 ? ` · Hao hụt ${amount(Number(detail.lossPercentage))}%` : ''}
                        </div>
                      </div>
                      <div className="text-right text-sm font-black">
                        {amount(Number(detail.quantity) * multiplier)} {detail.componentUnit ?? ''}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <p className="mb-0 mt-4 text-xs" style={{ color: 'var(--muted-foreground)' }}>
                Chỉ dùng để tra cứu; không thể chỉnh sửa công thức trên POS.
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
