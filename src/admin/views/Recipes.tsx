import { useState, useMemo, useEffect } from 'react'
import { useToast } from '../components/ToastProvider'
import { apiRequest } from '../lib/api/client'
import { ingredient as ingredientApi, product as productApi } from '../lib/api'
import { productSizes, recipeDetails, recipes as recipeApi, semiProducts } from '../lib/api/resource'
import type { IngredientRecord } from '../lib/api/ingredient'
import type { RecipeDetailRecord, RecipeRecord, SemiProductRecord } from '../lib/api/resource'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

interface RawMaterial {
  id: string
  name: string
  unit: string
  costPerUnit: number
}

const rawMaterials: RawMaterial[] = [
  { id: 'RM-01', name: 'Trà đen hảo hạng (Khô)', unit: 'g', costPerUnit: 150 },
  { id: 'RM-02', name: 'Trà lài khô', unit: 'g', costPerUnit: 180 },
  { id: 'RM-03', name: 'Hạt trân châu thô (Chưa luộc)', unit: 'g', costPerUnit: 35 },
  { id: 'RM-04', name: 'Đường cát trắng', unit: 'g', costPerUnit: 22 },
  { id: 'RM-05', name: 'Bột sữa béo Kievit', unit: 'g', costPerUnit: 80 },
  { id: 'RM-06', name: 'Whipping Cream Anchor', unit: 'ml', costPerUnit: 160 },
  { id: 'RM-07', name: 'Sữa đặc Larosee', unit: 'g', costPerUnit: 45 },
  { id: 'RM-08', name: 'Syrup Đào Monin', unit: 'ml', costPerUnit: 280 },
  { id: 'RM-09', name: 'Đào miếng Kronos', unit: 'miếng', costPerUnit: 2500 },
  { id: 'RM-10', name: 'Bộ Ly nhựa + Nắp + Ống hút + Túi', unit: 'bộ', costPerUnit: 1300 },
  { id: 'RM-11', name: 'Cam vàng sành', unit: 'g', costPerUnit: 30 },
  { id: 'RM-12', name: 'Sả cây tươi', unit: 'g', costPerUnit: 20 },
]

interface SemiFinishedRecipe {
  id: string
  recipeId?: number | null
  semiProductId?: number
  code: string
  name: string
  batchOutput: number
  outputUnit: string
  shelfLifeHours: number
  prepTimeMinutes: number
  storageGuide: string
  ingredients: {
    materialId: string
    amount: number
    detailId?: number
  }[]
}

const initialSemiRecipes: SemiFinishedRecipe[] = [
  {
    id: 'BTP-01',
    code: 'BTP-TRA-DEN',
    name: 'Nước cốt trà đen ủ sẵn',
    batchOutput: 4600,
    outputUnit: 'ml',
    shelfLifeHours: 4,
    prepTimeMinutes: 20,
    storageGuide: 'Ủ bình giữ nhiệt chuyên dụng, giữ nóng trên 65°C',
    ingredients: [
      { materialId: 'RM-01', amount: 200 },
    ]
  },
  {
    id: 'BTP-02',
    code: 'BTP-TRAN-CHAU',
    name: 'Trân châu đen đường nâu dẻo',
    batchOutput: 1800,
    outputUnit: 'g',
    shelfLifeHours: 6,
    prepTimeMinutes: 45,
    storageGuide: 'Nồi ủ trân châu giữ ấm, đảo đều mỗi 30 phút',
    ingredients: [
      { materialId: 'RM-03', amount: 1000 },
      { materialId: 'RM-04', amount: 200 },
    ]
  },
  {
    id: 'BTP-03',
    code: 'BTP-CHEESE-FOAM',
    name: 'Kem Macchiato / Cheese Foam',
    batchOutput: 1000,
    outputUnit: 'ml',
    shelfLifeHours: 24,
    prepTimeMinutes: 15,
    storageGuide: 'Bảo quản ngăn mát tủ lạnh 2°C - 5°C, đậy kín nắp',
    ingredients: [
      { materialId: 'RM-06', amount: 400 },
      { materialId: 'RM-05', amount: 100 },
      { materialId: 'RM-07', amount: 100 },
    ]
  },
  {
    id: 'BTP-04',
    code: 'BTP-NUOC-DUONG',
    name: 'Nước đường pha chế (Syrup 2:1)',
    batchOutput: 2000,
    outputUnit: 'ml',
    shelfLifeHours: 72,
    prepTimeMinutes: 10,
    storageGuide: 'Bảo quản nhiệt độ phòng nơi khô ráo, tránh ánh nắng',
    ingredients: [
      { materialId: 'RM-04', amount: 1500 },
    ]
  }
]

interface DrinkRecipe {
  id: string
  productId?: number
  categoryId?: number | null
  recipeId?: number | null
  sizeId?: number | null
  name: string
  category: string
  sellingPrice: number
  imageUrl: string
  size: string
  items: {
    type: 'raw' | 'semi'
    id: string
    amount: number
    detailId?: number
  }[]
}

const initialDrinks: DrinkRecipe[] = [
  {
    id: 'DR-01',
    name: 'Trà Sữa Trân Châu Hoàng Gia',
    category: 'Trà Sữa',
    size: 'Size L (700ml)',
    sellingPrice: 35000,
    imageUrl: 'https://images.unsplash.com/photo-1558857563-b37cf5a8feaa?w=500&auto=format&fit=crop&q=80',
    items: [
      { type: 'semi', id: 'BTP-01', amount: 150 },
      { type: 'raw', id: 'RM-05', amount: 30 },
      { type: 'semi', id: 'BTP-04', amount: 25 },
      { type: 'semi', id: 'BTP-02', amount: 60 },
      { type: 'raw', id: 'RM-10', amount: 1 },
    ]
  },
  {
    id: 'DR-02',
    name: 'Trà Đào Cam Sả Tươi',
    category: 'Trà Trái Cây',
    size: 'Size L (700ml)',
    sellingPrice: 39000,
    imageUrl: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
    items: [
      { type: 'semi', id: 'BTP-01', amount: 130 },
      { type: 'raw', id: 'RM-08', amount: 20 },
      { type: 'raw', id: 'RM-09', amount: 2 },
      { type: 'raw', id: 'RM-11', amount: 40 },
      { type: 'raw', id: 'RM-12', amount: 15 },
      { type: 'semi', id: 'BTP-04', amount: 20 },
      { type: 'raw', id: 'RM-10', amount: 1 },
    ]
  },
  {
    id: 'DR-03',
    name: 'Trà Đen Macchiato Kem Cheese',
    category: 'Macchiato',
    size: 'Size M (500ml)',
    sellingPrice: 42000,
    imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=500&auto=format&fit=crop&q=80',
    items: [
      { type: 'semi', id: 'BTP-01', amount: 180 },
      { type: 'semi', id: 'BTP-04', amount: 25 },
      { type: 'semi', id: 'BTP-03', amount: 70 },
      { type: 'raw', id: 'RM-10', amount: 1 },
    ]
  }
]

export default function Recipes() {
  const showToast = useToast()
  const [activeTab, setActiveTab] = useState<'drinks' | 'semi'>('drinks')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDrinkId, setSelectedDrinkId] = useState('')
  const [rawMaterials, setRawMaterials] = useState<RawMaterial[]>([])
  const [semiRecipes, setSemiRecipes] = useState<SemiFinishedRecipe[]>([])
  const [drinkRecipes, setDrinkRecipes] = useState<DrinkRecipe[]>([])
  const [recipeRecords, setRecipeRecords] = useState<RecipeRecord[]>([])
  const [recipeDetailRecords, setRecipeDetailRecords] = useState<RecipeDetailRecord[]>([])
  const [ingredientRecords, setIngredientRecords] = useState<IngredientRecord[]>([])
  const [semiProductRecords, setSemiProductRecords] = useState<SemiProductRecord[]>([])
  const [categoryRecords, setCategoryRecords] = useState<Array<{ categoryId: number; categoryName: string }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // State Modal Sửa món nước
  const [editingDrink, setEditingDrink] = useState<DrinkRecipe | null>(null)

  // State Modal Sửa bán thành phẩm
  const [editingSemi, setEditingSemi] = useState<SemiFinishedRecipe | null>(null)

  const reloadRecipes = async () => {
    try {
      const [products, ingredients, semiRecords, recipeRows, detailRows, categories, sizes] = await Promise.all([
        productApi.findAll(),
        ingredientApi.findAll(),
        semiProducts.findAll(),
        recipeApi.findAll(),
        recipeDetails.findAll(),
        apiRequest<Array<{ categoryId: number; categoryName: string }>>('catalog/categories'),
        productSizes.findAll(),
      ])
      setIngredientRecords(ingredients)
      setSemiProductRecords(semiRecords)
      setRecipeRecords(recipeRows)
      setRecipeDetailRecords(detailRows)
      setCategoryRecords(categories)
      setRawMaterials(ingredients.map(item => ({
        id: String(item.ingredientId),
        name: item.ingredientName,
        unit: item.unit,
        costPerUnit: Number(item.defaultUnitCost),
      })))

      const mappedSemi = semiRecords.map(semi => {
        const recipe = recipeRows.find(row => row.targetType === 'semiProduct' && row.semiProductId === semi.semiProductId)
        const details = recipe ? detailRows.filter(detail => detail.recipeId === recipe.recipeId && detail.componentType === 'INGREDIENT') : []
        return {
          id: String(semi.semiProductId),
          recipeId: recipe?.recipeId ?? null,
          semiProductId: semi.semiProductId,
          code: semi.semiProductCode,
          name: semi.semiProductName,
          batchOutput: Number(semi.batchStandardOutput),
          outputUnit: semi.outputUnit,
          shelfLifeHours: Number(semi.shelfLifeHours),
          prepTimeMinutes: semi.prepTimeMinutes,
          storageGuide: semi.storageGuide ?? '',
          ingredients: details.map(detail => ({
            materialId: String(detail.ingredientId),
            amount: Number(detail.quantity),
            detailId: detail.recipeDetailId,
          })),
        }
      })
      const mappedDrinks = products.filter(product => product.productType === 'processed').map(product => {
        const recipe = recipeRows.find(row => row.targetType === 'PRODUCT' && row.productId === product.productId)
        const details = recipe ? detailRows.filter(detail => detail.recipeId === recipe.recipeId) : []
        const size = sizes.find(row => row.productId === product.productId)
        return {
          id: String(product.productId),
          productId: product.productId,
          categoryId: product.categoryId,
          recipeId: recipe?.recipeId ?? null,
          sizeId: size?.sizeId ?? null,
          name: product.productName,
          category: categories.find(category => category.categoryId === product.categoryId)?.categoryName ?? 'Chưa phân loại',
          size: size?.sizeName ?? (product.volume ? `${product.volume} ${product.unit}` : product.unit),
          sellingPrice: Number(product.price),
          imageUrl: product.imageUrl ?? '',
          items: details.map(detail => ({
            type: detail.componentType === 'semiProduct' ? 'semi' as const : 'raw' as const,
            id: String(detail.componentType === 'semiProduct' ? detail.componentSemiProductId : detail.ingredientId),
            amount: Number(detail.quantity),
            detailId: detail.recipeDetailId,
          })),
        }
      })
      setSemiRecipes(mappedSemi)
      setDrinkRecipes(mappedDrinks)
      setSelectedDrinkId(previous => mappedDrinks.some(item => item.id === previous) ? previous : mappedDrinks[0]?.id ?? '')
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể tải dữ liệu công thức.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { void reloadRecipes() }, [])

  // 1. Bản đồ giá vốn Bán thành phẩm
  const semiCostMap = useMemo(() => {
    const map = new Map<string, number>()
    semiRecipes.forEach(s => {
      let totalBatchCost = 0
      s.ingredients.forEach(ing => {
        const raw = rawMaterials.find(r => r.id === ing.materialId)
        if (raw) totalBatchCost += ing.amount * raw.costPerUnit
      })
      const unitCost = s.batchOutput > 0 ? totalBatchCost / s.batchOutput : 0
      map.set(s.id, unitCost)
    })
    return map
  }, [semiRecipes])

  // 2. Tính toán tài chính món nước
  const drinkCalculations = useMemo(() => {
    return drinkRecipes.map(d => {
      let cogs = 0
      const detailedItems = d.items.map(it => {
        const isSemi = it.type === 'semi'
        const semiObj = isSemi ? semiRecipes.find(s => s.id === it.id) : null
        const rawObj = !isSemi ? rawMaterials.find(r => r.id === it.id) : null
        const name = isSemi ? semiObj?.name : rawObj?.name
        const unit = isSemi ? semiObj?.outputUnit : rawObj?.unit
        const unitCost = isSemi ? (semiCostMap.get(it.id) || 0) : (rawObj?.costPerUnit || 0)
        const cost = Math.round(it.amount * unitCost)
        cogs += cost

        return {
          ...it,
          name: name || 'Nguyên liệu',
          unit: unit || '',
          unitCost,
          cost
        }
      })

      const grossMargin = d.sellingPrice - cogs
      const marginPct = Number(((grossMargin / d.sellingPrice) * 100).toFixed(1))
      const cogsPct = Number(((cogs / d.sellingPrice) * 100).toFixed(1))

      return {
        ...d,
        cogs,
        grossMargin,
        marginPct,
        cogsPct,
        detailedItems
      }
    })
  }, [drinkRecipes, semiCostMap, semiRecipes])

  const selectedDrink = drinkCalculations.find(d => d.id === selectedDrinkId) || drinkCalculations[0]
  const categories = ['all', ...Array.from(new Set(drinkRecipes.map(d => d.category)))]

  // Lưu chỉnh sửa món nước
  const handleSaveDrinkEdit = async () => {
    if (!editingDrink) return
    setError('')
    try {
      const product = await productApi.findById(editingDrink.productId ?? Number(editingDrink.id))
      await productApi.updateByCode(product.productCode, {
        name: editingDrink.name.trim(),
        categoryId: editingDrink.categoryId,
        price: editingDrink.sellingPrice,
      })

      const recipe = editingDrink.recipeId
        ? await recipeApi.update(editingDrink.recipeId, { note: 'Định lượng chuẩn', isActive: true })
        : await recipeApi.create({
          recipeCode: `RECIPE-${product.productCode}`,
          targetType: 'PRODUCT',
          productId: product.productId,
          semiProductId: null,
          note: 'Định lượng chuẩn',
          isActive: true,
        })

      const sizePayload = {
        productId: product.productId,
        sizeName: editingDrink.size.trim(),
        sizeCode: editingDrink.size.trim().toUpperCase().replace(/[^A-Z0-9]+/g, '-'),
        extraPrice: 0,
        ingredientPercentage: 100,
      }
      if (editingDrink.sizeId) await productSizes.update(editingDrink.sizeId, sizePayload)
      else if (editingDrink.size.trim()) await productSizes.create(sizePayload)

      const existing = recipeDetailRecords.filter(detail => detail.recipeId === recipe.recipeId)
      const retainedIds = editingDrink.items.map(item => item.detailId).filter((id): id is number => id !== undefined)
      await Promise.all([
        ...editingDrink.items.map(item => {
          const detail = {
            recipeId: recipe.recipeId,
            componentType: item.type === 'semi' ? 'semiProduct' as const : 'INGREDIENT' as const,
            ingredientId: item.type === 'raw' ? Number(item.id) : null,
            componentSemiProductId: item.type === 'semi' ? Number(item.id) : null,
            quantity: item.amount,
            lossPercentage: 0,
            isOptional: false,
          }
          return item.detailId
            ? recipeDetails.update(item.detailId, detail)
            : recipeDetails.create(detail)
        }),
        ...existing.filter(detail => !retainedIds.includes(detail.recipeDetailId)).map(detail =>
          recipeDetails.delete(detail.recipeDetailId),
        ),
      ])
      setEditingDrink(null)
      await reloadRecipes()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể lưu công thức món.')
    }
  }

  const handleSaveSemiEdit = async () => {
    if (!editingSemi) return
    setError('')
    try {
      const current = semiProductRecords.find(item => item.semiProductId === editingSemi.semiProductId)
      if (!current) throw new Error('Không tìm thấy bán thành phẩm trong database.')
      await semiProducts.update(current.semiProductId, {
        semiProductCode: editingSemi.code.trim(),
        semiProductName: editingSemi.name.trim(),
        outputUnit: editingSemi.outputUnit,
        batchStandardOutput: editingSemi.batchOutput,
        shelfLifeHours: editingSemi.shelfLifeHours,
        prepTimeMinutes: editingSemi.prepTimeMinutes,
        storageGuide: editingSemi.storageGuide,
      })
      const recipe = editingSemi.recipeId
        ? await recipeApi.update(editingSemi.recipeId, { note: 'Định lượng chuẩn', isActive: true })
        : await recipeApi.create({
          recipeCode: `RECIPE-${editingSemi.code}`,
          targetType: 'semiProduct',
          productId: null,
          semiProductId: editingSemi.semiProductId,
          note: 'Định lượng chuẩn',
          isActive: true,
        })
      const existing = recipeDetailRecords.filter(detail => detail.recipeId === recipe.recipeId)
      const retainedIds = editingSemi.ingredients.map(item => item.detailId).filter((id): id is number => id !== undefined)
      await Promise.all([
        ...editingSemi.ingredients.map(item => {
          const detail = {
            recipeId: recipe.recipeId,
            componentType: 'INGREDIENT' as const,
            ingredientId: Number(item.materialId),
            componentSemiProductId: null,
            quantity: item.amount,
            lossPercentage: 0,
            isOptional: false,
          }
          return item.detailId
            ? recipeDetails.update(item.detailId, detail)
            : recipeDetails.create(detail)
        }),
        ...existing.filter(detail => !retainedIds.includes(detail.recipeDetailId)).map(detail =>
          recipeDetails.delete(detail.recipeDetailId),
        ),
      ])
      setEditingSemi(null)
      await reloadRecipes()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể lưu quy chuẩn bán thành phẩm.')
    }
  }

  const handleDeleteDrinkRecipe = async (drink: DrinkRecipe) => {
    if (!drink.recipeId || !window.confirm(`Xóa công thức của "${drink.name}"? Sản phẩm vẫn được giữ lại.`)) return
    try {
      await recipeApi.delete(drink.recipeId)
      await reloadRecipes()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xóa công thức món.')
    }
  }

  const handleDeleteSemiProduct = async (semi: SemiFinishedRecipe) => {
    if (!semi.semiProductId) return
    if (!window.confirm(`Xóa bán thành phẩm "${semi.name}"?`)) return
    try {
      await semiProducts.delete(semi.semiProductId)
      await reloadRecipes()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xóa bán thành phẩm đang được tham chiếu.')
    }
  }

  const handleCreateSemiProduct = async () => {
    const code = `BTP-${Date.now()}`
    try {
      const semi = await semiProducts.create({
        semiProductCode: code,
        semiProductName: 'Bán thành phẩm mới',
        outputUnit: 'g',
        batchStandardOutput: 1000,
        shelfLifeHours: 24,
        prepTimeMinutes: 15,
        storageGuide: '',
        standardCostPerUnit: 0,
        isActive: true,
      })
      const recipe = await recipeApi.create({
        recipeCode: `RECIPE-${code}`,
        targetType: 'semiProduct',
        productId: null,
        semiProductId: semi.semiProductId,
        note: 'Định lượng chuẩn',
        isActive: true,
      })
      setSemiProductRecords(previous => [...previous, semi])
      setSemiRecipes(previous => [{
        id: String(semi.semiProductId),
        recipeId: recipe.recipeId,
        semiProductId: semi.semiProductId,
        code: semi.semiProductCode,
        name: semi.semiProductName,
        batchOutput: Number(semi.batchStandardOutput),
        outputUnit: semi.outputUnit,
        shelfLifeHours: Number(semi.shelfLifeHours),
        prepTimeMinutes: semi.prepTimeMinutes,
        storageGuide: semi.storageGuide ?? '',
        ingredients: [],
      }, ...previous])
      setEditingSemi({
        id: String(semi.semiProductId),
        recipeId: recipe.recipeId,
        semiProductId: semi.semiProductId,
        code: semi.semiProductCode,
        name: semi.semiProductName,
        batchOutput: Number(semi.batchStandardOutput),
        outputUnit: semi.outputUnit,
        shelfLifeHours: Number(semi.shelfLifeHours),
        prepTimeMinutes: semi.prepTimeMinutes,
        storageGuide: semi.storageGuide ?? '',
        ingredients: [],
      })
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể tạo bán thành phẩm.')
    }
  }

  return (
    <div style={{ padding: '18px 24px', color: '#1e293b', width: '100%', boxSizing: 'border-box' }}>
      
      {/* 1. Header cấp HQ */}
      {error && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 12px' }}>{error}</p>}
      {loading && <p style={{ color: '#64748b', margin: '0 0 12px' }}>Đang tải công thức và danh mục...</p>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24 }}>📋</span>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Quản Trị Định Lượng & Công Thức Đa Tầng (HQ Master BOM)
            </h1>
            <span style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
              Tiêu chuẩn hóa toàn chuỗi
            </span>
          </div>
          <p style={{ fontSize: 12.5, color: '#64748b', margin: '3px 0 0' }}>
            Thiết lập công thức chuẩn cho món bán lẻ và quy chuẩn mẻ bán thành phẩm áp dụng đồng bộ xuống toàn bộ cửa hàng
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => {
              if (activeTab === 'semi') {
                void handleCreateSemiProduct()
                return
              }
              const productWithoutRecipe = drinkRecipes.find(drink => !drink.recipeId)
              if (!productWithoutRecipe) {
                showToast('Hãy tạo sản phẩm dạng pha chế trong Thực đơn trước khi lập công thức.', 'info')
                return
              }
              setEditingDrink({ ...productWithoutRecipe, items: [] })
            }}
            style={{
              background: '#00a884', color: '#fff', border: 'none', padding: '7px 14px',
              borderRadius: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
              boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
            }}
          >
            {activeTab === 'semi' ? '+ Tạo Bán Thành Phẩm' : '+ Tạo Công Thức Cho Sản Phẩm'}
          </button>
        </div>
      </div>

      {/* 2. Hàng Tabs & Bộ lọc danh mục (Combobox thuần chữ) */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '8px 12px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 3, borderRadius: 6 }}>
          <button
            onClick={() => setActiveTab('drinks')}
            style={{
              border: 'none',
              background: activeTab === 'drinks' ? '#fff' : 'transparent',
              padding: '6px 14px',
              borderRadius: 5,
              fontSize: 12.5,
              fontWeight: activeTab === 'drinks' ? 700 : 500,
              color: activeTab === 'drinks' ? '#0f172a' : '#64748b',
              boxShadow: activeTab === 'drinks' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              cursor: 'pointer'
            }}
          >
            Định Lượng Món Bán ({drinkRecipes.length})
          </button>

          <button
            onClick={() => setActiveTab('semi')}
            style={{
              border: 'none',
              background: activeTab === 'semi' ? '#fff' : 'transparent',
              padding: '6px 14px',
              borderRadius: 5,
              fontSize: 12.5,
              fontWeight: activeTab === 'semi' ? 700 : 500,
              color: activeTab === 'semi' ? '#0f172a' : '#64748b',
              boxShadow: activeTab === 'semi' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
              cursor: 'pointer'
            }}
          >
            Quy Chuẩn Mẻ Bán Thành Phẩm ({semiRecipes.length})
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* COMBOBOX THUẦN CHỮ - KHÔNG CÒN ICON */}
          {activeTab === 'drinks' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>Nhóm món:</span>
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                style={{
                  padding: '5px 10px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: '#0f172a',
                  border: '1.5px solid #00a884',
                  borderRadius: 6,
                  background: '#fff',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="all">Tất cả danh mục ({drinkRecipes.length})</option>
                {categories.filter(c => c !== 'all').map(cat => (
                  <option key={cat} value={cat}>
                    {cat} ({drinkRecipes.filter(d => d.category === cat).length})
                  </option>
                ))}
              </select>
            </div>
          )}

          <input
            type="text"
            placeholder="Tìm món hoặc nguyên liệu..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ padding: '5px 10px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 5, width: 200, outline: 'none' }}
          />
        </div>
      </div>

      {/* =========================================================================
          TAB 1: MÓN BÁN TRỰC TIẾP (MASTER - DETAIL DÙNG ẢNH DEMO ĐẸP CÓ SẴN)
      ========================================================================= */}
      {activeTab === 'drinks' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 16, alignItems: 'start' }}>
          
          {/* CỘT TRÁI: DANH SÁCH MÓN */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {drinkCalculations
              .filter(d => (selectedCategory === 'all' || d.category === selectedCategory) &&
                           d.name.toLowerCase().includes(searchTerm.toLowerCase()))
              .map(drink => {
                const isSelected = drink.id === selectedDrinkId
                const isHealthyCogs = drink.cogsPct <= 35

                return (
                  <div
                    key={drink.id}
                    onClick={() => setSelectedDrinkId(drink.id)}
                    style={{
                      display: 'flex',
                      gap: 12,
                      background: '#fff',
                      borderRadius: 8,
                      padding: 10,
                      border: isSelected ? '2px solid #00a884' : '1px solid #e2e8f0',
                      boxShadow: isSelected ? '0 3px 10px rgba(0, 168, 132, 0.12)' : '0 1px 2px rgba(0,0,0,0.02)',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease-in-out'
                    }}
                  >
                    <div style={{ width: 84, height: 84, borderRadius: 6, overflow: 'hidden', flexShrink: 0, position: 'relative', background: '#f1f5f9' }}>
                      <img
                        src={drink.imageUrl}
                        alt={drink.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                      <span style={{ position: 'absolute', bottom: 4, left: 4, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: 9, fontWeight: 700, padding: '1px 4px', borderRadius: 3 }}>
                        {drink.size}
                      </span>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>{drink.category}</span>
                          <span style={{
                            fontSize: 10.5, fontWeight: 700, padding: '1px 6px', borderRadius: 4,
                            background: isHealthyCogs ? '#ecfdf5' : '#fffbeb',
                            color: isHealthyCogs ? '#059669' : '#b45309'
                          }}>
                            COGS: {drink.cogsPct}%
                          </span>
                        </div>
                        <strong style={{ fontSize: 14, color: isSelected ? '#00a884' : '#0f172a', lineHeight: 1.3, display: 'block', marginTop: 2 }}>
                          {drink.name}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #f8fafc', paddingTop: 6 }}>
                        <div>
                          <div style={{ fontSize: 10, color: '#94a3b8' }}>Giá vốn NVL</div>
                          <strong style={{ fontSize: 12.5, color: '#b91c1c', fontFamily: 'monospace' }}>{fmt(drink.cogs)}</strong>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: 10, color: '#94a3b8' }}>Giá niêm yết</div>
                          <strong style={{ fontSize: 13.5, color: '#0f172a', fontWeight: 800 }}>{fmt(drink.sellingPrice)}</strong>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>

          {/* CỘT PHẢI: CHI TIẾT ĐỊNH LƯỢNG BOM */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 18, boxShadow: '0 1px 3px rgba(0,0,0,0.02)', position: 'sticky', top: 16 }}>
            {selectedDrink && (
              <>
                <div style={{ display: 'flex', gap: 14, paddingBottom: 14, borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
                  <img
                    src={selectedDrink.imageUrl}
                    alt={selectedDrink.name}
                    style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>Mã: {selectedDrink.id} · {selectedDrink.size}</span>
                      <div style={{ display: 'flex', gap: 5 }}>
                        <button
                          onClick={() => setEditingDrink(JSON.parse(JSON.stringify(selectedDrink)))}
                          style={{ background: '#00a884', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 5, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                        >
                          Sửa công thức
                        </button>
                        {selectedDrink.recipeId && (
                          <button
                            onClick={() => void handleDeleteDrinkRecipe(selectedDrink)}
                            style={{ background: '#fff', color: '#dc2626', border: '1px solid #fecaca', padding: '4px 8px', borderRadius: 5, fontSize: 11, cursor: 'pointer' }}
                          >
                            Xóa
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{selectedDrink.name}</div>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                      Giá bán: <strong style={{ color: '#0f172a' }}>{fmt(selectedDrink.sellingPrice)}</strong> · Lợi nhuận gộp: <strong style={{ color: '#059669' }}>{fmt(selectedDrink.grossMargin)}</strong> ({selectedDrink.marginPct}%)
                    </div>
                  </div>
                </div>

                <div style={{ margin: '14px 0 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 5 }}>
                    <span style={{ color: '#475569', fontWeight: 600 }}>Tỷ lệ Giá vốn (COGS) / Giá bán niêm yết</span>
                    <span><strong>{fmt(selectedDrink.cogs)}</strong> trên <strong>{fmt(selectedDrink.sellingPrice)}</strong></span>
                  </div>
                  <div style={{ width: '100%', height: 7, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: `${selectedDrink.cogsPct}%`, background: '#00a884' }} />
                    <div style={{ width: `${selectedDrink.marginPct}%`, background: '#e2e8f0' }} />
                  </div>
                </div>

                <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 8, letterSpacing: '0.04em' }}>
                  Bảng định lượng chuẩn trừ kho tự động (BOM)
                </div>

                <div style={{ border: '1px solid #f1f5f9', borderRadius: 6, overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', fontWeight: 600 }}>THÀNH PHẦN</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', fontWeight: 600 }}>PHÂN LOẠI</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>ĐỊNH LƯỢNG</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>ĐƠN GIÁ</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>CHI PHÍ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedDrink.detailedItems.map((it, idx) => (
                        <tr key={idx} style={{ borderBottom: '1px solid #f8fafc' }}>
                          <td style={{ padding: '8px 10px', fontWeight: 600, color: '#1e293b' }}>{it.name}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            {it.type === 'semi' ? (
                              <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 700 }}>
                                Bán thành phẩm
                              </span>
                            ) : (
                              <span style={{ background: '#f1f5f9', color: '#475569', padding: '1px 6px', borderRadius: 4, fontSize: 10, fontWeight: 600 }}>
                                Nguyên liệu thô
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 600 }}>
                            {it.amount} {it.unit}
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', color: '#64748b', fontFamily: 'monospace' }}>
                            {it.unitCost.toFixed(1)}₫
                          </td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
                            {fmt(it.cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ marginTop: 14, background: '#f8fafc', padding: '10px 12px', borderRadius: 6, fontSize: 11.5, color: '#64748b' }}>
                  ✓ Định lượng này được đồng bộ trực tiếp xuống ứng dụng POS của toàn bộ các chi nhánh.
                </div>
              </>
            )}
          </div>

        </div>
      )}

      {/* =========================================================================
          TAB 2: QUY CHUẨN MẺ BÁN THÀNH PHẨM (HQ MASTER SPEC)
      ========================================================================= */}
      {activeTab === 'semi' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 16 }}>
          {semiRecipes
            .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.code.toLowerCase().includes(searchTerm.toLowerCase()))
            .map(semi => {
              const unitCost = semiCostMap.get(semi.id) || 0
              let totalBatchCost = 0
              semi.ingredients.forEach(ing => {
                const raw = rawMaterials.find(r => r.id === ing.materialId)
                if (raw) totalBatchCost += ing.amount * raw.costPerUnit
              })

              return (
                <div
                  key={semi.id}
                  style={{
                    background: '#fff',
                    border: '1px solid #e2e8f0',
                    borderRadius: 8,
                    padding: 16,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: '#0284c7', background: '#f0f9ff', padding: '1px 6px', borderRadius: 3, fontFamily: 'monospace' }}>
                          {semi.code}
                        </span>
                        <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 4 }}>
                          {semi.name}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <span style={{ fontSize: 11, background: '#fef3c7', color: '#b45309', border: '1px solid #fde68a', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
                          Hạn dùng: {semi.shelfLifeHours}h
                        </span>
                        <span style={{ fontSize: 11, background: '#f1f5f9', color: '#475569', padding: '2px 7px', borderRadius: 4, fontWeight: 600 }}>
                          Nấu: {semi.prepTimeMinutes}p
                        </span>
                      </div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '8px 10px', borderRadius: 6, fontSize: 11.5, color: '#475569', marginBottom: 12, borderLeft: '3px solid #0284c7' }}>
                      <strong>Bảo quản chuẩn:</strong> {semi.storageGuide}
                    </div>

                    <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, marginBottom: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                        <span style={{ color: '#64748b' }}>Sản lượng thu được chuẩn:</span>
                        <strong style={{ color: '#059669', fontSize: 13 }}>
                          {semi.batchOutput.toLocaleString('vi-VN')} {semi.outputUnit} / mẻ
                        </strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <span style={{ color: '#64748b' }}>Chi phí nguyên liệu 1 mẻ:</span>
                        <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>
                          {fmt(totalBatchCost)}
                        </strong>
                      </div>
                    </div>

                    <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase', marginBottom: 6 }}>
                      Công thức phối trộn nguyên liệu thô:
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 14 }}>
                      {semi.ingredients.map(ing => {
                        const raw = rawMaterials.find(r => r.id === ing.materialId)
                        const ingCost = (raw?.costPerUnit || 0) * ing.amount
                        return (
                          <div key={ing.materialId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, padding: '5px 8px', background: '#f8fafc', borderRadius: 4 }}>
                            <span style={{ color: '#334155' }}>• {raw?.name}</span>
                            <span style={{ fontWeight: 600, color: '#0f172a' }}>
                              {ing.amount} {raw?.unit} <span style={{ color: '#94a3b8', fontWeight: 400 }}>({fmt(ingCost)})</span>
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>Đơn giá vốn tính vào ly:</div>
                      <div style={{ fontSize: 13, fontWeight: 800, color: '#00a884', fontFamily: 'monospace' }}>
                        {unitCost.toFixed(2)}₫ / {semi.outputUnit}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 5 }}>
                      <button
                        onClick={() => setEditingSemi(JSON.parse(JSON.stringify(semi)))}
                        style={{
                          background: '#f8fafc', border: '1px solid #cbd5e1', padding: '5px 12px',
                          borderRadius: 5, fontSize: 11.5, fontWeight: 600, cursor: 'pointer', color: '#334155'
                        }}
                      >
                        Cập nhật quy chuẩn
                      </button>
                      <button
                        onClick={() => void handleDeleteSemiProduct(semi)}
                        style={{ background: '#fff', color: '#dc2626', border: '1px solid #fecaca', padding: '5px 9px', borderRadius: 5, fontSize: 11, cursor: 'pointer' }}
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
        </div>
      )}

      {/* =========================================================================
          MODAL 1: CHỈNH SỬA CÔNG THỨC MÓN NƯỚC (ĐÃ BỎ LINK ẢNH)
      ========================================================================= */}
      {editingDrink && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setEditingDrink(null)}
        >
          <div style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 580, padding: 22, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 16, color: '#0f172a' }}>Chỉnh Sửa Công Thức: {editingDrink.name}</strong>
              <button onClick={() => setEditingDrink(null)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: '#94a3b8' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Tên món</label>
                <input
                  type="text"
                  value={editingDrink.name}
                  onChange={e => setEditingDrink({ ...editingDrink, name: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Nhóm danh mục</label>
                <select
                  value={editingDrink.category}
                  onChange={e => {
                    const category = categoryRecords.find(item => item.categoryName === e.target.value)
                    setEditingDrink({ ...editingDrink, category: e.target.value, categoryId: category?.categoryId ?? null })
                  }}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff' }}
                >
                  {categoryRecords.map(category => <option key={category.categoryId} value={category.categoryName}>{category.categoryName}</option>)}
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Size ly</label>
                <input
                  type="text"
                  value={editingDrink.size}
                  onChange={e => setEditingDrink({ ...editingDrink, size: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5 }}
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Giá niêm yết (VNĐ)</label>
                <input
                  type="number"
                  value={editingDrink.sellingPrice}
                  onChange={e => setEditingDrink({ ...editingDrink, sellingPrice: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5, fontWeight: 700 }}
                />
              </div>
            </div>

            {/* BẢNG SỬA NGUYÊN LIỆU THÀNH PHẦN */}
            <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Định lượng thành phần (BOM)</span>
              <button
                onClick={() => {
                  setEditingDrink({
                    ...editingDrink,
                    items: [...editingDrink.items, { type: 'raw', id: 'RM-10', amount: 1 }]
                  })
                }}
                style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '3px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
              >
                + Thêm thành phần
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
              {editingDrink.items.map((it, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#f8fafc', padding: 6, borderRadius: 5, border: '1px solid #e2e8f0' }}>
                  <select
                    value={`${it.type}:${it.id}`}
                    onChange={e => {
                      const [newType, newId] = e.target.value.split(':') as ['raw' | 'semi', string]
                      const updated = [...editingDrink.items]
                      updated[idx] = { ...updated[idx], type: newType, id: newId }
                      setEditingDrink({ ...editingDrink, items: updated })
                    }}
                    style={{ flex: 2, padding: '4px 6px', fontSize: 11.5, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                  >
                    <optgroup label="Bán thành phẩm">
                      {semiRecipes.map(s => (
                        <option key={s.id} value={`semi:${s.id}`}>{s.name} ({s.outputUnit})</option>
                      ))}
                    </optgroup>
                    <optgroup label="Nguyên liệu thô">
                      {rawMaterials.map(r => (
                        <option key={r.id} value={`raw:${r.id}`}>{r.name} ({r.unit})</option>
                      ))}
                    </optgroup>
                  </select>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 110 }}>
                    <input
                      type="number"
                      min={0}
                      value={it.amount}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0
                        const updated = [...editingDrink.items]
                        updated[idx].amount = val
                        setEditingDrink({ ...editingDrink, items: updated })
                      }}
                      style={{ width: '100%', padding: '4px 6px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'right' }}
                    />
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      {it.type === 'semi' ? semiRecipes.find(s => s.id === it.id)?.outputUnit : rawMaterials.find(r => r.id === it.id)?.unit}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      const updated = editingDrink.items.filter((_, i) => i !== idx)
                      setEditingDrink({ ...editingDrink, items: updated })
                    }}
                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 14 }}
                    title="Xóa dòng này"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                onClick={() => setEditingDrink(null)}
                style={{ border: '1px solid #cbd5e1', background: '#fff', padding: '6px 14px', borderRadius: 5, fontSize: 12, cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                onClick={handleSaveDrinkEdit}
                style={{ border: 'none', background: '#00a884', color: '#fff', padding: '6px 16px', borderRadius: 5, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                Lưu Thay Đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: CẬP NHẬT QUY CHUẨN MẺ BÁN THÀNH PHẨM (SEMI RECIPE)
      ========================================================================= */}
      {editingSemi && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setEditingSemi(null)}
        >
          <div style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 540, padding: 22, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 16, color: '#0f172a' }}>Cập Nhật Quy Chuẩn: {editingSemi.name}</strong>
              <button onClick={() => setEditingSemi(null)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: '#94a3b8' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Tên bán thành phẩm</label>
                <input
                  type="text"
                  value={editingSemi.name}
                  onChange={e => setEditingSemi({ ...editingSemi, name: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Mã BTP</label>
                <input
                  type="text"
                  value={editingSemi.code}
                  onChange={e => setEditingSemi({ ...editingSemi, code: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5, fontFamily: 'monospace' }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>
                  Sản lượng thu được chuẩn ({editingSemi.outputUnit})
                </label>
                <input
                  type="number"
                  value={editingSemi.batchOutput}
                  onChange={e => setEditingSemi({ ...editingSemi, batchOutput: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5, fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Hạn dùng (Giờ)</label>
                <input
                  type="number"
                  value={editingSemi.shelfLifeHours}
                  onChange={e => setEditingSemi({ ...editingSemi, shelfLifeHours: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 5 }}
                />
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Hướng dẫn bảo quản chuẩn</label>
                <input
                  type="text"
                  value={editingSemi.storageGuide}
                  onChange={e => setEditingSemi({ ...editingSemi, storageGuide: e.target.value })}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 5 }}
                />
              </div>
            </div>

            {/* BẢNG SỬA NGUYÊN LIỆU THÔ CỦA MẺ */}
            <div style={{ fontSize: 12, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Nguyên liệu thô cho 1 mẻ</span>
              <button
                onClick={() => {
                  setEditingSemi({
                    ...editingSemi,
                    ingredients: [...editingSemi.ingredients, { materialId: 'RM-01', amount: 100 }]
                  })
                }}
                style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', padding: '3px 8px', borderRadius: 4, fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
              >
                + Thêm nguyên liệu thô
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14 }}>
              {editingSemi.ingredients.map((ing, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center', background: '#f8fafc', padding: 6, borderRadius: 5, border: '1px solid #e2e8f0' }}>
                  <select
                    value={ing.materialId}
                    onChange={e => {
                      const updated = [...editingSemi.ingredients]
                      updated[idx].materialId = e.target.value
                      setEditingSemi({ ...editingSemi, ingredients: updated })
                    }}
                    style={{ flex: 2, padding: '4px 6px', fontSize: 11.5, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                  >
                    {rawMaterials.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.unit})</option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 100 }}>
                    <input
                      type="number"
                      min={0}
                      value={ing.amount}
                      onChange={e => {
                        const val = parseFloat(e.target.value) || 0
                        const updated = [...editingSemi.ingredients]
                        updated[idx].amount = val
                        setEditingSemi({ ...editingSemi, ingredients: updated })
                      }}
                      style={{ width: '100%', padding: '4px 6px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, textAlign: 'right' }}
                    />
                    <span style={{ fontSize: 11, color: '#64748b' }}>
                      {rawMaterials.find(r => r.id === ing.materialId)?.unit}
                    </span>
                  </div>

                  <button
                    onClick={() => {
                      const updated = editingSemi.ingredients.filter((_, i) => i !== idx)
                      setEditingSemi({ ...editingSemi, ingredients: updated })
                    }}
                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: 14 }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                onClick={() => setEditingSemi(null)}
                style={{ border: '1px solid #cbd5e1', background: '#fff', padding: '6px 14px', borderRadius: 5, fontSize: 12, cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                onClick={handleSaveSemiEdit}
                style={{ border: 'none', background: '#0284c7', color: '#fff', padding: '6px 16px', borderRadius: 5, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                Lưu Quy Chuẩn
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}