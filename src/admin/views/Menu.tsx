import React, { useState, ChangeEvent } from 'react'
import { stores, storePrices } from '../data/mockData'

function fmt(n: number) { 
  return n.toLocaleString('vi-VN') + '₫' 
}

// ==============================================================================
// 1. KIỂU DỮ LIỆU ĐỒNG BỘ BACKEND & FILE UPLOAD
// ==============================================================================

export interface ToppingItem {
  toppingId: number
  toppingCode: string
  toppingName: string
  price: number
  itemType: 'semiProduct' | 'INGREDIENT'
  linkedItemName: string
  standardQuantity: number
  unit: string
  imagePreview: string
  imageFile?: File
  isActive: boolean
}

export interface ProductItem {
  productId: number
  productCode: string
  productName: string
  categoryName: string
  price: number
  costEstimate: number
  outputVatRate: number
  productType: 'processed' | 'packaged'
  imagePreview: string
  imageFile?: File
  volume: number
  unit: string
  isActive: boolean
  allowedToppingIds: number[]
}

// ==============================================================================
// 2. MOCK DATA BAN ĐẦU
// ==============================================================================

const initialToppings: ToppingItem[] = [
  {
    toppingId: 1,
    toppingCode: 'TOP0001',
    toppingName: 'Trân Châu Đen Đường Nâu',
    price: 6000,
    itemType: 'semiProduct',
    linkedItemName: 'BTP Trân châu đen dẻo',
    standardQuantity: 40,
    unit: 'g',
    imagePreview: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=400&auto=format&fit=crop&q=80',
    isActive: true
  },
  {
    toppingId: 2,
    toppingCode: 'TOP0002',
    toppingName: 'Kem Cheese Macchiato',
    price: 10000,
    itemType: 'semiProduct',
    linkedItemName: 'BTP Kem Cheese Foam',
    standardQuantity: 60,
    unit: 'ml',
    imagePreview: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&auto=format&fit=crop&q=80',
    isActive: true
  },
  {
    toppingId: 3,
    toppingCode: 'TOP0003',
    toppingName: 'Đào Miếng Giòn Ngâm',
    price: 8000,
    itemType: 'INGREDIENT',
    linkedItemName: 'Đào miếng hộp Kronos',
    standardQuantity: 2,
    unit: 'miếng',
    imagePreview: 'https://images.unsplash.com/photo-1629853406326-80572e92c2db?w=400&auto=format&fit=crop&q=80',
    isActive: true
  },
  {
    toppingId: 4,
    toppingCode: 'TOP0004',
    toppingName: 'Thạch Nha Đam Tươi',
    price: 6000,
    itemType: 'INGREDIENT',
    linkedItemName: 'Nha đam đường Aloka',
    standardQuantity: 35,
    unit: 'g',
    imagePreview: 'https://images.unsplash.com/photo-1595981267035-7b04ca84a82d?w=400&auto=format&fit=crop&q=80',
    isActive: true
  }
]

const initialProducts: ProductItem[] = [
  {
    productId: 1,
    productCode: 'PRD00001',
    productName: 'Trà Sữa Trân Châu Hoàng Gia',
    categoryName: 'Trà Sữa',
    price: 35000,
    costEstimate: 11200,
    outputVatRate: 8.00,
    productType: 'processed',
    volume: 700,
    unit: 'ml',
    imagePreview: 'https://images.unsplash.com/photo-1558857563-b37cf5a8feaa?w=500&auto=format&fit=crop&q=80',
    isActive: true,
    allowedToppingIds: [1, 2, 4]
  },
  {
    productId: 2,
    productCode: 'PRD00002',
    productName: 'Trà Đào Cam Sả Thanh Nhiệt',
    categoryName: 'Trà Trái Cây',
    price: 39000,
    costEstimate: 12500,
    outputVatRate: 8.00,
    productType: 'processed',
    volume: 700,
    unit: 'ml',
    imagePreview: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
    isActive: true,
    allowedToppingIds: [3, 4]
  },
  {
    productId: 3,
    productCode: 'PRD00003',
    productName: 'Nước Suối Aquafina 500ml',
    categoryName: 'Đóng Chai',
    price: 10000,
    costEstimate: 4200,
    outputVatRate: 8.00,
    productType: 'packaged',
    volume: 500,
    unit: 'chai',
    imagePreview: 'https://images.unsplash.com/photo-1548839140-29a749e1bc4e?w=500&auto=format&fit=crop&q=80',
    isActive: true,
    allowedToppingIds: []
  }
]

const retailStores = stores.filter(s => s.type === 'retail')

interface Props {
  storeId?: number
  storeName?: string
}

export default function Menu({ storeId = 2, storeName = 'Cơ sở 1 – Q.1' }: Props) {
  const [activeTab, setActiveTab] = useState<'products' | 'toppings' | 'store-prices'>('products')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')

  const [productsList, setProductsList] = useState<ProductItem[]>(initialProducts)
  const [toppingsList, setToppingsList] = useState<ToppingItem[]>(initialToppings)

  const [selectedProductId, setSelectedProductId] = useState<number>(initialProducts[0].productId)
  const [selectedToppingId, setSelectedToppingId] = useState<number>(initialToppings[0].toppingId)

  const [editingProduct, setEditingProduct] = useState<ProductItem | null>(null)
  const [editingTopping, setEditingTopping] = useState<ToppingItem | null>(null)

  // State giá theo từng cửa hàng (Key: `storeId-productId`)
  const [selectedPriceStore, setSelectedPriceStore] = useState<number>(storeId || (retailStores[0]?.id ?? 2))
  const [storeCustomPrices, setStoreCustomPrices] = useState<Record<string, number>>(() => {
    const overrides: Record<string, number> = {}
    storePrices.forEach(sp => {
      overrides[`${sp.storeId}-${sp.productId}`] = sp.price
    })
    return overrides
  })

  const categories = ['all', ...Array.from(new Set(productsList.map(p => p.categoryName)))]
  const currentProduct = productsList.find(p => p.productId === selectedProductId) || productsList[0]
  const currentTopping = toppingsList.find(t => t.toppingId === selectedToppingId) || toppingsList[0]
  const currentStoreInfo = retailStores.find(s => s.id === selectedPriceStore)
  const activeCustomPriceCount = productsList.filter(p => storeCustomPrices[`${selectedPriceStore}-${p.productId}`] !== undefined).length

  // Xử lý chọn file ảnh Sản phẩm
  const handleProductImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && editingProduct) {
      const file = e.target.files[0]
      setEditingProduct({
        ...editingProduct,
        imagePreview: URL.createObjectURL(file),
        imageFile: file
      })
    }
  }

  // Xử lý chọn file ảnh Topping
  const handleToppingImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && editingTopping) {
      const file = e.target.files[0]
      setEditingTopping({
        ...editingTopping,
        imagePreview: URL.createObjectURL(file),
        imageFile: file
      })
    }
  }

  const handleSaveProduct = () => {
    if (!editingProduct) return
    setProductsList(prev => prev.map(p => p.productId === editingProduct.productId ? editingProduct : p))
    setEditingProduct(null)
  }

  const handleSaveTopping = () => {
    if (!editingTopping) return
    setToppingsList(prev => prev.map(t => t.toppingId === editingTopping.toppingId ? editingTopping : t))
    setEditingTopping(null)
  }

  const handlePriceChange = (productId: number, newPrice: number) => {
    const key = `${selectedPriceStore}-${productId}`
    if (newPrice > 0) setStoreCustomPrices(prev => ({ ...prev, [key]: newPrice }))
  }

  const handleDiffChange = (productId: number, basePrice: number, diff: number) => {
    const key = `${selectedPriceStore}-${productId}`
    const np = basePrice + diff
    if (np > 0) setStoreCustomPrices(prev => ({ ...prev, [key]: np }))
  }

  const handleResetSinglePrice = (productId: number) => {
    const key = `${selectedPriceStore}-${productId}`
    setStoreCustomPrices(prev => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const handleResetAllPrices = () => {
    if (confirm(`Khôi phục tất cả món tại ${currentStoreInfo?.name} về đúng giá chuẩn HQ?`)) {
      setStoreCustomPrices(prev => {
        const next = { ...prev }
        productsList.forEach(p => delete next[`${selectedPriceStore}-${p.productId}`])
        return next
      })
    }
  }

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 24px)', width: '100%', boxSizing: 'border-box', color: '#1e293b' }}>
      
      {/* 1. Header Quản lý */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>🍽️</span>
            <h1 style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: 0, letterSpacing: '-0.02em' }}>
              Quản Trị Thực Đơn & Giá Bán Chuỗi
            </h1>
            <span style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #a7f3d0', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
              🏬 {storeName}
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#64748b', margin: '3px 0 0' }}>
            Quản lý danh mục món, ma trận topping kèm định lượng kho và tùy biến giá bán theo cơ sở
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {activeTab === 'products' && (
            <button
              onClick={() => {
                const newId = productsList.length + 1
                const newProd: ProductItem = {
                  productId: newId,
                  productCode: `PRD0000${newId}`,
                  productName: 'Món nước mới',
                  categoryName: 'Trà Sữa',
                  price: 35000,
                  costEstimate: 11000,
                  outputVatRate: 8.00,
                  productType: 'processed',
                  volume: 700,
                  unit: 'ml',
                  imagePreview: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?w=500&auto=format&fit=crop&q=80',
                  isActive: true,
                  allowedToppingIds: [1]
                }
                setProductsList([...productsList, newProd])
                setSelectedProductId(newId)
                setEditingProduct(newProd)
              }}
              style={{ background: '#00a884', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Tạo Món Bán
            </button>
          )}

          {activeTab === 'toppings' && (
            <button
              onClick={() => {
                const newId = toppingsList.length + 1
                const newTop: ToppingItem = {
                  toppingId: newId,
                  toppingCode: `TOP000${newId}`,
                  toppingName: 'Topping mới',
                  price: 6000,
                  itemType: 'semiProduct',
                  linkedItemName: 'BTP Trân châu thạch',
                  standardQuantity: 30,
                  unit: 'g',
                  imagePreview: 'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=400&auto=format&fit=crop&q=80',
                  isActive: true
                }
                setToppingsList([...toppingsList, newTop])
                setSelectedToppingId(newId)
                setEditingTopping(newTop)
              }}
              style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
            >
              + Thêm Topping
            </button>
          )}
        </div>
      </div>

      {/* 2. Thanh Tabs Điều Hướng & Bộ Lọc */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', padding: '6px 10px', borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 2, borderRadius: 6 }}>
          <button
            onClick={() => setActiveTab('products')}
            style={{
              border: 'none',
              background: activeTab === 'products' ? '#fff' : 'transparent',
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 12,
              fontWeight: activeTab === 'products' ? 700 : 500,
              color: activeTab === 'products' ? '#0f172a' : '#64748b',
              boxShadow: activeTab === 'products' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer'
            }}
          >
            ☕ Sản Phẩm ({productsList.length})
          </button>
          <button
            onClick={() => setActiveTab('toppings')}
            style={{
              border: 'none',
              background: activeTab === 'toppings' ? '#fff' : 'transparent',
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 12,
              fontWeight: activeTab === 'toppings' ? 700 : 500,
              color: activeTab === 'toppings' ? '#0f172a' : '#64748b',
              boxShadow: activeTab === 'toppings' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer'
            }}
          >
            🧋 Topping ({toppingsList.length})
          </button>
          <button
            onClick={() => setActiveTab('store-prices')}
            style={{
              border: 'none',
              background: activeTab === 'store-prices' ? '#fff' : 'transparent',
              padding: '6px 12px',
              borderRadius: 5,
              fontSize: 12,
              fontWeight: activeTab === 'store-prices' ? 700 : 500,
              color: activeTab === 'store-prices' ? '#00a884' : '#64748b',
              boxShadow: activeTab === 'store-prices' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              cursor: 'pointer'
            }}
          >
            🏷️ Giá Tại Chi Nhánh
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {activeTab === 'products' && (
            <select
              value={selectedCategory}
              onChange={e => setSelectedCategory(e.target.value)}
              style={{ padding: '5px 8px', fontSize: 12, fontWeight: 600, color: '#0f172a', border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả nhóm ({productsList.length})</option>
              {categories.filter(c => c !== 'all').map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          )}

          <input
            type="text"
            placeholder={activeTab === 'toppings' ? 'Tìm tên/mã topping...' : 'Tìm tên/mã món...'}
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ padding: '5px 8px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 5, width: 200, outline: 'none' }}
          />
        </div>
      </div>

      {/* =========================================================================
          TAB 1: SẢN PHẨM & MÓN BÁN (MASTER - DETAIL)
      ========================================================================= */}
      {activeTab === 'products' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 14, alignItems: 'start' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {productsList
              .filter(p => (selectedCategory === 'all' || p.categoryName === selectedCategory) &&
                           p.productName.toLowerCase().includes(searchTerm.toLowerCase()))
              .map(prod => {
                const isSelected = prod.productId === selectedProductId
                const marginPct = Math.round(((prod.price - prod.costEstimate) / prod.price) * 100)

                return (
                  <div
                    key={prod.productId}
                    onClick={() => setSelectedProductId(prod.productId)}
                    style={{
                      display: 'flex', gap: 10, background: '#fff', borderRadius: 6, padding: 8,
                      border: isSelected ? '2px solid #00a884' : '1px solid #e2e8f0',
                      cursor: 'pointer', transition: 'border-color 0.15s'
                    }}
                  >
                    <div style={{ width: 70, height: 70, borderRadius: 5, overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                      <img src={prod.imagePreview} alt={prod.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <span style={{ position: 'absolute', bottom: 3, left: 3, background: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: 8.5, fontWeight: 700, padding: '1px 4px', borderRadius: 2 }}>
                        {prod.productType === 'processed' ? `${prod.volume}${prod.unit}` : 'Gói'}
                      </span>
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 10, color: '#0284c7', fontWeight: 700, fontFamily: 'monospace' }}>
                            {prod.productCode} · {prod.categoryName}
                          </span>
                          <span style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: prod.isActive ? '#ecfdf5' : '#f1f5f9', color: prod.isActive ? '#059669' : '#94a3b8' }}>
                            {prod.isActive ? 'Bán' : 'Ẩn'}
                          </span>
                        </div>
                        <strong style={{ fontSize: 13, color: isSelected ? '#00a884' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', marginTop: 2 }}>
                          {prod.productName}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #f8fafc', paddingTop: 4 }}>
                        <span style={{ fontSize: 11, color: '#64748b' }}>Vốn: {fmt(prod.costEstimate)} ({marginPct}%)</span>
                        <strong style={{ fontSize: 13, color: '#0f172a' }}>{fmt(prod.price)}</strong>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, position: 'sticky', top: 16 }}>
            {currentProduct && (
              <>
                <div style={{ display: 'flex', gap: 12, paddingBottom: 12, borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
                  <img src={currentProduct.imagePreview} alt={currentProduct.productName} style={{ width: 68, height: 68, borderRadius: 6, objectFit: 'cover' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>{currentProduct.productCode} · Thuế VAT: {currentProduct.outputVatRate}%</span>
                      <button
                        onClick={() => setEditingProduct(JSON.parse(JSON.stringify(currentProduct)))}
                        style={{ background: '#00a884', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Sửa món
                      </button>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{currentProduct.productName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                      Giá chuẩn: <strong style={{ color: '#00a884' }}>{fmt(currentProduct.price)}</strong> · Định mức: <strong>{currentProduct.volume} {currentProduct.unit}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                    Topping Cho Phép Gọi Cùng ({currentProduct.allowedToppingIds.length})
                  </div>

                  {currentProduct.allowedToppingIds.length === 0 ? (
                    <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', padding: '10px', borderRadius: 6, textAlign: 'center', fontSize: 11.5, color: '#64748b' }}>
                      Món này không hỗ trợ thêm topping.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {currentProduct.allowedToppingIds.map(topId => {
                        const top = toppingsList.find(t => t.toppingId === topId)
                        if (!top) return null

                        return (
                          <div key={top.toppingId} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 5 }}>
                            <img src={top.imagePreview} alt={top.toppingName} style={{ width: 28, height: 28, borderRadius: 3, objectFit: 'cover' }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 11, fontWeight: 700, color: '#1e293b', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{top.toppingName}</div>
                              <div style={{ fontSize: 10, color: '#059669', fontWeight: 600 }}>+{fmt(top.price)}</div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

        </div>
      )}

      {/* =========================================================================
          TAB 2: TOPPING ĐI KÈM (MASTER - DETAIL)
      ========================================================================= */}
      {activeTab === 'toppings' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.8fr', gap: 14, alignItems: 'start' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {toppingsList
              .filter(t => t.toppingName.toLowerCase().includes(searchTerm.toLowerCase()) || t.toppingCode.toLowerCase().includes(searchTerm.toLowerCase()))
              .map(top => {
                const isSelected = top.toppingId === selectedToppingId

                return (
                  <div
                    key={top.toppingId}
                    onClick={() => setSelectedToppingId(top.toppingId)}
                    style={{
                      display: 'flex', gap: 10, background: '#fff', borderRadius: 6, padding: 8,
                      border: isSelected ? '2px solid #0284c7' : '1px solid #e2e8f0',
                      cursor: 'pointer', transition: 'border-color 0.15s'
                    }}
                  >
                    <div style={{ width: 64, height: 64, borderRadius: 5, overflow: 'hidden', flexShrink: 0, position: 'relative' }}>
                      <img src={top.imagePreview} alt={top.toppingName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>

                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 10, color: '#0284c7', fontWeight: 700, fontFamily: 'monospace' }}>{top.toppingCode}</span>
                          <span style={{ fontSize: 9.5, fontWeight: 700, padding: '1px 5px', borderRadius: 3, background: top.itemType === 'semiProduct' ? '#eff6ff' : '#fef3c7', color: top.itemType === 'semiProduct' ? '#1d4ed8' : '#b45309' }}>
                            {top.itemType === 'semiProduct' ? 'BTP Nấu' : 'Kho Thô'}
                          </span>
                        </div>
                        <strong style={{ fontSize: 13, color: isSelected ? '#0284c7' : '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block', marginTop: 2 }}>
                          {top.toppingName}
                        </strong>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderTop: '1px solid #f8fafc', paddingTop: 4 }}>
                        <span style={{ fontSize: 11, color: '#64748b' }}>Múc: {top.standardQuantity} {top.unit}</span>
                        <strong style={{ fontSize: 13, color: '#0f172a' }}>+{fmt(top.price)}</strong>
                      </div>
                    </div>
                  </div>
                )
              })}
          </div>

          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: 16, position: 'sticky', top: 16 }}>
            {currentTopping && (
              <>
                <div style={{ display: 'flex', gap: 12, paddingBottom: 12, borderBottom: '1px solid #e2e8f0', alignItems: 'center' }}>
                  <img src={currentTopping.imagePreview} alt={currentTopping.toppingName} style={{ width: 68, height: 68, borderRadius: 6, objectFit: 'cover' }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 10.5, color: '#64748b', fontWeight: 600 }}>{currentTopping.toppingCode}</span>
                      <button
                        onClick={() => setEditingTopping(JSON.parse(JSON.stringify(currentTopping)))}
                        style={{ background: '#0284c7', color: '#fff', border: 'none', padding: '4px 10px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}
                      >
                        Sửa Topping
                      </button>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, color: '#0f172a', marginTop: 2 }}>{currentTopping.toppingName}</div>
                    <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>
                      Phụ thu: <strong style={{ color: '#0284c7' }}>+{fmt(currentTopping.price)}</strong> · Định mức: <strong>{currentTopping.standardQuantity} {currentTopping.unit}</strong>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>
                    Cơ Chế Trừ Tồn Kho Khi Bán
                  </div>
                  <div style={{ background: '#f8fafc', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Nguồn khấu trừ:</span>
                      <strong style={{ color: '#0f172a' }}>{currentTopping.itemType === 'semiProduct' ? 'Bán Thành Phẩm (BTP Nấu mẻ)' : 'Kho Nguyên Liệu Thô'}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Mặt hàng trừ kho:</span>
                      <strong style={{ color: '#0284c7' }}>{currentTopping.linkedItemName}</strong>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>Định lượng tiêu hao / phần:</span>
                      <strong style={{ color: '#059669' }}>{currentTopping.standardQuantity} {currentTopping.unit}</strong>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

        </div>
      )}

      {/* =========================================================================
          TAB 3: BẢNG GIÁ THEO CHI NHÁNH (THIẾT KẾ MỚI GỌN GÀNG)
      ========================================================================= */}
      {activeTab === 'store-prices' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          
          <div style={{
            background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#334151' }}>Chi nhánh:</span>
              <select
                value={selectedPriceStore}
                onChange={e => setSelectedPriceStore(Number(e.target.value))}
                style={{ padding: '5px 10px', fontSize: 12.5, fontWeight: 700, color: '#0369a1', border: '1.5px solid #0284c7', borderRadius: 5, background: '#f0f9ff', outline: 'none' }}
              >
                {retailStores.map(s => (
                  <option key={s.id} value={s.id}>🏬 {s.name} ({s.code})</option>
                ))}
              </select>

              <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 9999, background: activeCustomPriceCount > 0 ? '#fef3c7' : '#ecfdf5', color: activeCustomPriceCount > 0 ? '#92400e' : '#047857' }}>
                {activeCustomPriceCount > 0 ? `⚡ ${activeCustomPriceCount} món có giá riêng` : '✓ Đang dùng 100% giá chuẩn'}
              </span>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {activeCustomPriceCount > 0 && (
                <button
                  onClick={handleResetAllPrices}
                  style={{ background: '#fff', color: '#64748b', border: '1px solid #cbd5e1', borderRadius: 5, padding: '5px 10px', fontSize: 11.5, fontWeight: 600, cursor: 'pointer' }}
                >
                  ↺ Về chuẩn tất cả
                </button>
              )}
              <button
                onClick={() => alert(`Đã lưu và đồng bộ bảng giá xuống quầy POS ${currentStoreInfo?.name}!`)}
                style={{ background: '#00a884', color: '#fff', border: 'none', borderRadius: 5, padding: '5px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
              >
                💾 Lưu Bảng Giá
              </button>
            </div>
          </div>

         {/* Bảng giá FULL 100% MÀN HÌNH - KHÔNG BỊ CO CỤM - KHÔNG NHẢY GIÁ */}
          <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden', width: '100%' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, tableLayout: 'fixed' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e2e8f0', background: '#fafbfc' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', color: '#64748b', fontSize: 11, fontWeight: 700, width: '42%' }}>
                    TÊN MÓN
                  </th>
                  <th style={{ padding: '12px 14px', textAlign: 'right', color: '#64748b', fontSize: 11, fontWeight: 700, width: '16%' }}>
                    GIÁ CHUẨN HQ
                  </th>
                  <th style={{ padding: '12px 14px', textAlign: 'center', color: '#64748b', fontSize: 11, fontWeight: 700, width: '16%' }}>
                    CHÊNH LỆCH (+/-)
                  </th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', color: '#0369a1', fontSize: 11, fontWeight: 700, width: '18%' }}>
                    GIÁ TẠI QUÁN
                  </th>
                  <th style={{ padding: '12px 14px', textAlign: 'center', color: '#64748b', fontSize: 11, fontWeight: 700, width: '8%' }}>
                    LẠI GIÁ
                  </th>
                </tr>
              </thead>
              <tbody>
                {productsList
                  .filter(p => p.productName.toLowerCase().includes(searchTerm.toLowerCase()))
                  .map(p => {
                    const key = `${selectedPriceStore}-${p.productId}`
                    const override = storeCustomPrices[key]
                    const currentPrice = override ?? p.price
                    const diff = currentPrice - p.price
                    const hasOverride = override !== undefined

                    return (
                      <tr key={p.productId} style={{ borderBottom: '1px solid #f1f5f9', background: hasOverride ? '#f0fdf4' : 'transparent' }}>
                        {/* 1. Tên món: Dãn tự nhiên theo 42% màn hình */}
                        <td style={{ padding: '12px 16px', overflow: 'hidden' }}>
                          <div style={{ fontWeight: 700, color: '#1e293b', fontSize: 13.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.productName}
                          </div>
                          <span style={{ fontSize: 11, color: '#64748b' }}>{p.categoryName}</span>
                        </td>

                        {/* 2. Giá chuẩn HQ */}
                        <td style={{ padding: '12px 14px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: '#64748b', fontSize: 13 }}>
                          {fmt(p.price)}
                        </td>

                        {/* 3. Input Chênh lệch */}
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="number"
                              step="500"
                              value={diff === 0 ? '' : diff}
                              placeholder="±0"
                              onChange={e => handleDiffChange(p.productId, p.price, Number(e.target.value))}
                              style={{
                                width: 78,
                                padding: '5px 6px',
                                fontSize: 12,
                                textAlign: 'right',
                                fontFamily: 'monospace',
                                fontWeight: 700,
                                borderRadius: 5,
                                border: '1px solid ' + (diff !== 0 ? (diff > 0 ? '#86efac' : '#fca5a5') : '#cbd5e1'),
                                background: diff !== 0 ? (diff > 0 ? '#f0fdf4' : '#fef2f2') : '#fff',
                                color: diff > 0 ? '#15803d' : diff < 0 ? '#b91c1c' : '#64748b'
                              }}
                            />
                            <span style={{ fontSize: 11, color: '#94a3b8' }}>₫</span>
                          </div>
                        </td>

                        {/* 4. Cột Giá tại quán (Khoá cố định vị trí, tuyệt đối không nhảy) */}
                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6
                          }}>
                            <input
                              type="number"
                              step="500"
                              value={currentPrice}
                              onChange={e => handlePriceChange(p.productId, Number(e.target.value))}
                              style={{
                                width: 100,
                                padding: '5px 8px',
                                fontSize: 13,
                                fontWeight: 700,
                                textAlign: 'right',
                                fontFamily: 'monospace',
                                borderRadius: 5,
                                border: hasOverride ? '1.5px solid #00a884' : '1px solid #cbd5e1',
                                color: hasOverride ? '#047857' : '#0f172a',
                                background: hasOverride ? '#fff' : '#fafbfc'
                              }}
                            />

                            {/* Slot giữ chỗ 60px cố định: Có tag hay không có tag thì ô input vẫn đứng im một chỗ */}
                            <div style={{ width: 60, textAlign: 'left', flexShrink: 0 }}>
                              {hasOverride && (
                                <span style={{
                                  display: 'inline-block',
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: '2px 6px',
                                  borderRadius: 4,
                                  background: diff >= 0 ? '#dcfce7' : '#fee2e2',
                                  color: diff >= 0 ? '#15803d' : '#991b1b',
                                  whiteSpace: 'nowrap',
                                  lineHeight: 1.2
                                }}>
                                  {diff > 0 ? `+${fmt(diff)}` : fmt(diff)}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 5. Nút Khôi phục chuẩn */}
                        <td style={{ padding: '12px 14px', textAlign: 'center' }}>
                          {hasOverride ? (
                            <button
                              onClick={() => handleResetSinglePrice(p.productId)}
                              title="Khôi phục giá chuẩn"
                              style={{
                                background: '#f1f5f9',
                                border: '1px solid #cbd5e1',
                                borderRadius: 4,
                                padding: '3px 8px',
                                fontSize: 11,
                                color: '#64748b',
                                cursor: 'pointer'
                              }}
                            >
                              ↺
                            </button>
                          ) : (
                            <span style={{ fontSize: 11, color: '#cbd5e1' }}>Chuẩn</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* =========================================================================
          MODAL 1: SỬA SẢN PHẨM & UPLOAD ẢNH LOCAL
      ========================================================================= */}
      {editingProduct && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 14 }}
          onClick={() => setEditingProduct(null)}
        >
          <div style={{ background: '#fff', borderRadius: 8, width: '100%', maxWidth: 540, padding: 18, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>Chỉnh Sửa Món: {editingProduct.productName}</strong>
              <button onClick={() => setEditingProduct(null)} style={{ border: 'none', background: 'none', fontSize: 16, cursor: 'pointer', color: '#94a3b8' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              
              <div style={{ gridColumn: 'span 2', display: 'flex', gap: 10, alignItems: 'center', background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px dashed #cbd5e1' }}>
                <img src={editingProduct.imagePreview} alt="Preview" style={{ width: 56, height: 56, borderRadius: 4, objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334151', display: 'block', marginBottom: 3 }}>
                    Ảnh món (Tải từ máy)
                  </label>
                  <input type="file" accept="image/*" onChange={handleProductImageSelect} style={{ fontSize: 11, color: '#64748b' }} />
                </div>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Tên món</label>
                <input
                  type="text"
                  value={editingProduct.productName}
                  onChange={e => setEditingProduct({ ...editingProduct, productName: e.target.value })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Danh mục</label>
                <select
                  value={editingProduct.categoryName}
                  onChange={e => setEditingProduct({ ...editingProduct, categoryName: e.target.value })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="Trà Sữa">Trà Sữa</option>
                  <option value="Trà Trái Cây">Trà Trái Cây</option>
                  <option value="Đóng Chai">Đóng Chai</option>
                  <option value="Cà Phê">Cà Phê</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Giá niêm yết (VNĐ)</label>
                <input
                  type="number"
                  value={editingProduct.price}
                  onChange={e => setEditingProduct({ ...editingProduct, price: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Định mức ({editingProduct.unit})</label>
                <input
                  type="number"
                  value={editingProduct.volume}
                  onChange={e => setEditingProduct({ ...editingProduct, volume: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>VAT (%)</label>
                <input
                  type="number"
                  value={editingProduct.outputVatRate}
                  onChange={e => setEditingProduct({ ...editingProduct, outputVatRate: parseFloat(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4 }}
                />
              </div>
            </div>

            <div style={{ fontSize: 11, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase', marginBottom: 6 }}>
              Topping Chọn Kèm Hợp Lệ
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, marginBottom: 14 }}>
              {toppingsList.map(t => {
                const isChecked = editingProduct.allowedToppingIds.includes(t.toppingId)

                return (
                  <label key={t.toppingId} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 6px', border: '1px solid #e2e8f0', borderRadius: 4, background: isChecked ? '#ecfdf5' : '#fff', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={e => {
                        if (e.target.checked) {
                          setEditingProduct({
                            ...editingProduct,
                            allowedToppingIds: [...editingProduct.allowedToppingIds, t.toppingId]
                          })
                        } else {
                          setEditingProduct({
                            ...editingProduct,
                            allowedToppingIds: editingProduct.allowedToppingIds.filter(id => id !== t.toppingId)
                          })
                        }
                      }}
                    />
                    <span style={{ fontSize: 11, color: '#1e293b', fontWeight: isChecked ? 700 : 500 }}>
                      {t.toppingName} (+{fmt(t.price)})
                    </span>
                  </label>
                )
              })}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button onClick={() => setEditingProduct(null)} style={{ border: '1px solid #cbd5e1', background: '#fff', padding: '5px 12px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}>
                Hủy
              </button>
              <button onClick={handleSaveProduct} style={{ border: 'none', background: '#00a884', color: '#fff', padding: '5px 14px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                Lưu Thay Đổi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: SỬA TOPPING & UPLOAD ẢNH LOCAL
      ========================================================================= */}
      {editingTopping && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 14 }}
          onClick={() => setEditingTopping(null)}
        >
          <div style={{ background: '#fff', borderRadius: 8, width: '100%', maxWidth: 480, padding: 18, maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: '#0f172a' }}>Chỉnh Sửa Topping: {editingTopping.toppingName}</strong>
              <button onClick={() => setEditingTopping(null)} style={{ border: 'none', background: 'none', fontSize: 16, cursor: 'pointer', color: '#94a3b8' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
              
              <div style={{ gridColumn: 'span 2', display: 'flex', gap: 10, alignItems: 'center', background: '#f8fafc', padding: 8, borderRadius: 6, border: '1px dashed #cbd5e1' }}>
                <img src={editingTopping.imagePreview} alt="Preview" style={{ width: 56, height: 56, borderRadius: 4, objectFit: 'cover' }} />
                <div style={{ flex: 1 }}>
                  <label style={{ fontSize: 11.5, fontWeight: 700, color: '#334151', display: 'block', marginBottom: 3 }}>
                    Ảnh Topping (Tải từ máy)
                  </label>
                  <input type="file" accept="image/*" onChange={handleToppingImageSelect} style={{ fontSize: 11, color: '#64748b' }} />
                </div>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Tên Topping</label>
                <input
                  type="text"
                  value={editingTopping.toppingName}
                  onChange={e => setEditingTopping({ ...editingTopping, toppingName: e.target.value })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Phụ thu (VNĐ)</label>
                <input
                  type="number"
                  value={editingTopping.price}
                  onChange={e => setEditingTopping({ ...editingTopping, price: parseInt(e.target.value) || 0 })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Định mức / phần</label>
                <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
                  <input
                    type="number"
                    value={editingTopping.standardQuantity}
                    onChange={e => setEditingTopping({ ...editingTopping, standardQuantity: parseFloat(e.target.value) || 0 })}
                    style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4 }}
                  />
                  <span style={{ fontSize: 11, color: '#64748b' }}>{editingTopping.unit}</span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Nguồn trừ kho</label>
                <select
                  value={editingTopping.itemType}
                  onChange={e => setEditingTopping({ ...editingTopping, itemType: e.target.value as any })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                >
                  <option value="semiProduct">Bán Thành Phẩm (BTP Nấu)</option>
                  <option value="INGREDIENT">Nguyên Liệu Thô (Kho)</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 2 }}>Mặt hàng kho liên kết</label>
                <input
                  type="text"
                  value={editingTopping.linkedItemName}
                  onChange={e => setEditingTopping({ ...editingTopping, linkedItemName: e.target.value })}
                  style={{ width: '100%', padding: '5px 7px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              <button onClick={() => setEditingTopping(null)} style={{ border: '1px solid #cbd5e1', background: '#fff', padding: '5px 12px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}>
                Hủy
              </button>
              <button onClick={handleSaveTopping} style={{ border: 'none', background: '#0284c7', color: '#fff', padding: '5px 14px', borderRadius: 4, fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                Lưu Topping
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}