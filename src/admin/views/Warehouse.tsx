import { useState } from 'react'
import { ingredients, stores } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export type ItemType = 'ingredients' | 'readyProducts'

// Sản phẩm đóng gói bán sẵn
type ReadyProduct = {
  id: string
  name: string
  category: string
  unit: string
  cost: number
  price: number
  warehouseStock: number
  shop1Stock: number
  shop2Stock: number
  minLevel: number
}

const initialReadyProducts: ReadyProduct[] = [
  { id: 'RP-01', name: 'Nước suối Aquafina 500ml', category: 'Đóng chai', unit: 'Chai', cost: 4000, price: 10000, warehouseStock: 240, shop1Stock: 48, shop2Stock: 24, minLevel: 20 },
  { id: 'RP-02', name: 'Bánh Mousse Cacao', category: 'Bánh tươi', unit: 'Cái', cost: 18000, price: 35000, warehouseStock: 0, shop1Stock: 12, shop2Stock: 6, minLevel: 5 },
  { id: 'RP-03', name: 'Bánh Croissant Bơ Tỏi', category: 'Bánh tươi', unit: 'Cái', cost: 15000, price: 32000, warehouseStock: 20, shop1Stock: 8, shop2Stock: 4, minLevel: 5 },
  { id: 'RP-04', name: 'Hạt điều rang muối đóng lon', category: 'Snack', unit: 'Lon', cost: 28000, price: 50000, warehouseStock: 60, shop1Stock: 15, shop2Stock: 10, minLevel: 10 },
]

type ModalAction = {
  type: 'transferToStore' | 'storeRequest' | 'returnToWarehouse'
  item: {
    id: string | number
    name: string
    unit: string
    currentStock: number
    isReadyProduct: boolean
  }
}

interface Props {
  storeId?: number
  isHQ?: boolean
}

export default function Warehouse({ storeId }: Props) {
  const [viewType, setViewType] = useState<ItemType>('ingredients')
  const [selectedBranch, setSelectedBranch] = useState<string>(
    storeId ? (storeId === 1 ? 'wh' : storeId === 2 ? 'cn01' : 'cn02') : 'wh'
  )
  const [statusFilter, setStatusFilter] = useState<'all' | 'low'>('all')
  const [search, setSearch] = useState('')

  // State dữ liệu tồn
  const [ingredientList] = useState(ingredients)
  const [readyProdList] = useState(initialReadyProducts)

  // State Modal thao tác điều chuyển / trả hàng / yêu cầu cấp
  const [modalAction, setModalAction] = useState<ModalAction | null>(null)
  const [actionQty, setActionQty] = useState<string>('5')
  const [targetStoreId, setTargetStoreId] = useState<number>(2)
  const [actionNote, setActionNote] = useState<string>('')

  // Xác định xem đang xem ở góc nhìn Cửa hàng hay Kho tổng
  const isStoreView = selectedBranch === 'cn01' || selectedBranch === 'cn02'
  const currentBranchLabel = selectedBranch === 'wh'
    ? 'Kho Tổng Trung Tâm'
    : selectedBranch === 'cn01'
      ? 'Cơ sở 1 – Q.1'
      : 'Cơ sở 2 – P.Nhuận'

  // Tính tồn kho theo kho / chi nhánh cụ thể đã chọn
  const getStock = (whStock: number, shopStock: number, isReadyProd: boolean = false, item?: ReadyProduct) => {
    if (isReadyProd && item) {
      if (selectedBranch === 'cn01') return item.shop1Stock
      if (selectedBranch === 'cn02') return item.shop2Stock
      return item.warehouseStock
    }

    if (selectedBranch === 'cn01') return shopStock
    if (selectedBranch === 'cn02') return Math.round(shopStock * 0.7)
    return whStock
  }

  // Lọc nguyên liệu
  const filteredIngredients = ingredientList.filter(i => {
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase()) || i.supplier.toLowerCase().includes(search.toLowerCase())
    const curStock = getStock(i.warehouseStock, i.shopStock)
    const isLow = curStock <= i.minLevel
    if (statusFilter === 'low' && !isLow) return false
    return matchSearch
  })

  // Lọc sản phẩm bán sẵn
  const filteredReadyProducts = readyProdList.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase())
    const curStock = getStock(p.warehouseStock, 0, true, p)
    const isLow = curStock <= p.minLevel
    if (statusFilter === 'low' && !isLow) return false
    return matchSearch
  })

  const totalValuationIngredients = ingredientList.reduce((sum, i) => sum + (getStock(i.warehouseStock, i.shopStock) * i.cost), 0)
  const totalValuationReady = readyProdList.reduce((sum, p) => sum + (getStock(p.warehouseStock, 0, true, p) * p.cost), 0)
  const totalValuation = viewType === 'ingredients' ? totalValuationIngredients : totalValuationReady

  const lowStockCount = viewType === 'ingredients'
    ? ingredientList.filter(i => getStock(i.warehouseStock, i.shopStock) <= i.minLevel).length
    : readyProdList.filter(p => getStock(p.warehouseStock, 0, true, p) <= p.minLevel).length

  // Xử lý gửi lệnh Điều chuyển / Yêu cầu cấp / Trả hàng
  const handleConfirmAction = () => {
    if (!modalAction) return
    const qty = parseFloat(actionQty)
    if (isNaN(qty) || qty <= 0) {
      alert('Vui lòng nhập số lượng hợp lệ!')
      return
    }

    if (modalAction.type === 'transferToStore') {
      alert(`Đã lập lệnh điều chuyển ${qty} ${modalAction.item.unit} "${modalAction.item.name}" từ Kho Tổng đến ${stores.find(s=>s.id===targetStoreId)?.name || 'Cửa hàng'}!`)
    } else if (modalAction.type === 'returnToWarehouse') {
      if (qty > modalAction.item.currentStock) {
        alert(`Số lượng trả vượt quá tồn thực tế tại cơ sở (${modalAction.item.currentStock} ${modalAction.item.unit})!`)
        return
      }
      alert(`Đã lập phiếu trả ${qty} ${modalAction.item.unit} "${modalAction.item.name}" về Kho Tổng thành công!`)
    } else {
      alert(`Đã gửi yêu cầu cấp thêm ${qty} ${modalAction.item.unit} "${modalAction.item.name}" tới Quản lý Kho Tổng!`)
    }

    setModalAction(null)
    setActionQty('5')
    setActionNote('')
  }

  return (
    <div style={{ padding: '16px 24px', color: '#1f2937' }}>
      
      {/* 1. Header & Điều hướng hành động */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>📦</span>
            <h1 style={{ fontSize: 19, fontWeight: 700, color: '#111827', margin: 0 }}>
              {isStoreView ? 'Tồn Kho & Điều Phối Cửa Hàng' : 'Kiểm Soát Tồn Kho Tổng'}
            </h1>
            <span style={{
              background: isStoreView ? '#fef3c7' : '#ecfdf5',
              color: isStoreView ? '#92400e' : '#047857',
              border: `1px solid ${isStoreView ? '#fde68a' : '#a7f3d0'}`,
              padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600
            }}>
              {currentBranchLabel}
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', margin: '3px 0 0' }}>
            {isStoreView 
              ? 'Theo dõi tồn quầy thực tế, tạo phiếu yêu cầu cấp hàng hoặc trả hàng về Kho tổng' 
              : 'Theo dõi tồn kho tổng và chủ động điều chuyển hàng xuống các cơ sở'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {/* Bộ chọn chi nhánh nhanh (Đã bỏ tùy chọn Toàn chuỗi) */}
          <select
            value={selectedBranch}
            onChange={e => setSelectedBranch(e.target.value)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1.5px solid #00a884', borderRadius: 6, background: '#fff', fontWeight: 600, color: '#065f46', outline: 'none' }}
          >
            <option value="wh">📦 Kho Tổng Trung Tâm</option>
            <option value="cn01">🏬 Cơ sở 1 – Q.1</option>
            <option value="cn02">🏬 Cơ sở 2 – P.Nhuận</option>
          </select>
        </div>
      </div>

      {/* 2. Hàng chỉ số nhanh (KPI Tồn kho) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 14 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 14px' }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Giá trị hàng trong kho</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#00a884', margin: '3px 0 1px' }}>{fmt(totalValuation)}</div>
          <div style={{ fontSize: 11, color: '#6b7280' }}>Theo giá vốn nhập gần nhất</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 14px' }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Mặt hàng chạm đáy cảnh báo</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: lowStockCount > 0 ? '#ef4444' : '#10b981', margin: '3px 0 1px' }}>
            {lowStockCount} mặt hàng
          </div>
          <div style={{ fontSize: 11, color: lowStockCount > 0 ? '#991b1b' : '#047857' }}>
            {lowStockCount > 0 ? (isStoreView ? 'Cần gửi yêu cầu cấp hàng' : 'Cần lập lệnh điều chuyển') : 'Tồn kho đang ở mức an toàn'}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '10px 14px' }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Chế độ vận hành kho</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111827', margin: '5px 0 1px' }}>
            {isStoreView ? '🏬 Kho tại quán (Quầy Bar)' : '📦 Kho Tổng Trung Tâm'}
          </div>
          <div style={{ fontSize: 11, color: '#6b7280' }}>
            {isStoreView ? 'Cho phép yêu cầu cấp & trả hàng' : 'Cho phép xuất lệnh chuyển kho'}
          </div>
        </div>
      </div>

      {/* 3. Thanh điều hướng Tab & Bộ lọc */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 10 }}>
        
        {/* Toggle 2 nhóm hàng */}
        <div style={{ display: 'flex', background: '#e5e7eb', padding: 2, borderRadius: 6 }}>
          <button
            onClick={() => setViewType('ingredients')}
            style={{
              border: 'none',
              background: viewType === 'ingredients' ? '#fff' : 'transparent',
              color: viewType === 'ingredients' ? '#111827' : '#6b7280',
              padding: '6px 14px', borderRadius: 4, fontSize: 12.5,
              fontWeight: viewType === 'ingredients' ? 600 : 400, cursor: 'pointer',
            }}
          >
            ☕ Nguyên liệu ({ingredientList.length})
          </button>
          <button
            onClick={() => setViewType('readyProducts')}
            style={{
              border: 'none',
              background: viewType === 'readyProducts' ? '#fff' : 'transparent',
              color: viewType === 'readyProducts' ? '#111827' : '#6b7280',
              padding: '6px 14px', borderRadius: 4, fontSize: 12.5,
              fontWeight: viewType === 'readyProducts' ? 600 : 400, cursor: 'pointer',
            }}
          >
            🥐 Sản phẩm bán sẵn / Bánh ({readyProdList.length})
          </button>
        </div>

        {/* Lọc trạng thái & tìm kiếm */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as any)}
            style={{ padding: '5px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả mức tồn</option>
            <option value="low">⚠ Chỉ mặt hàng sắp hết</option>
          </select>

          <input
            type="search"
            placeholder="Tìm tên hàng, nhà cung cấp..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            style={{ width: 210, padding: '5px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, outline: 'none' }}
          />
        </div>
      </div>

      {/* 4. Bảng danh sách Tồn kho (Đã bỏ cột Ước tính số ly) */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 840 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TÊN MẶT HÀNG</th>
                <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐVT</th>
                <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TỒN THỰC TẾ</th>
                {viewType === 'readyProducts' && (
                  <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>GIÁ NIÊM YẾT</th>
                )}
                <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐỊNH MỨC TỐI THIỂU</th>
                <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>GIÁ TRỊ TỒN</th>
                <th style={{ padding: '10px 14px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TRẠNG THÁI</th>
                <th style={{ padding: '10px 14px', textAlign: 'right', minWidth: 190 }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {/* BẢNG NGUYÊN LIỆU */}
              {viewType === 'ingredients' && filteredIngredients.map(i => {
                const stock = getStock(i.warehouseStock, i.shopStock)
                const isLow = stock <= i.minLevel

                return (
                  <tr key={i.id} style={{ borderBottom: '1px solid #f3f4f6', background: isLow ? '#fffbfb' : 'transparent' }}>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#111827' }}>{i.name}</div>
                      <div style={{ fontSize: 10.5, color: '#9ca3af' }}>NCC: {i.supplier}</div>
                    </td>

                    <td style={{ padding: '10px 14px', color: '#6b7280' }}>{i.unit}</td>

                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <span className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: isLow ? '#dc2626' : '#111827' }}>
                        {stock}
                      </span>
                      <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 4 }}>{i.unit}</span>
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right', color: '#6b7280' }} className="mono">
                      {i.minLevel} {i.unit}
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#374151' }} className="mono">
                      {fmt(stock * i.cost)}
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4,
                        background: isLow ? '#fee2e2' : '#ecfdf5',
                        color: isLow ? '#991b1b' : '#047857'
                      }}>
                        {isLow ? '⚠ Chạm đáy' : '✓ Đủ hàng'}
                      </span>
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        {!isStoreView ? (
                          <button
                            onClick={() => setModalAction({
                              type: 'transferToStore',
                              item: { id: i.id, name: i.name, unit: i.unit, currentStock: i.warehouseStock, isReadyProduct: false }
                            })}
                            style={{
                              background: '#00a884', color: '#fff', border: 'none', borderRadius: 5,
                              padding: '4px 9px', fontSize: 11.5, fontWeight: 600, cursor: 'pointer'
                            }}
                          >
                            ↗ Chuyển đến Cửa hàng
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => setModalAction({
                                type: 'storeRequest',
                                item: { id: i.id, name: i.name, unit: i.unit, currentStock: stock, isReadyProduct: false }
                              })}
                              style={{
                                background: isLow ? '#0284c7' : '#f0f9ff',
                                color: isLow ? '#fff' : '#0369a1',
                                border: '1px solid #bae6fd',
                                borderRadius: 5, padding: '4px 8px', fontSize: 11.5, fontWeight: 600, cursor: 'pointer'
                              }}
                              title="Yêu cầu Kho tổng bổ sung"
                            >
                              + Yêu cầu cấp
                            </button>

                            <button
                              onClick={() => setModalAction({
                                type: 'returnToWarehouse',
                                item: { id: i.id, name: i.name, unit: i.unit, currentStock: stock, isReadyProduct: false }
                              })}
                              style={{
                                background: '#fff', color: '#7c3aed', border: '1px solid #ddd6fe',
                                borderRadius: 5, padding: '4px 8px', fontSize: 11.5, fontWeight: 500, cursor: 'pointer'
                              }}
                              title="Hàng cận date, dư thừa hoặc lỗi gửi trả về Kho tổng"
                            >
                              ↩ Trả về Kho
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}

              {/* BẢNG SẢN PHẨM BÁN SẴN */}
              {viewType === 'readyProducts' && filteredReadyProducts.map(p => {
                const stock = getStock(p.warehouseStock, 0, true, p)
                const isLow = stock <= p.minLevel

                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f3f4f6', background: isLow ? '#fffbfb' : 'transparent' }}>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#111827' }}>{p.name}</div>
                      <div style={{ fontSize: 10.5, color: '#9ca3af' }}>Loại: {p.category} · Mã: {p.id}</div>
                    </td>

                    <td style={{ padding: '10px 14px', color: '#6b7280' }}>{p.unit}</td>

                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <span className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: isLow ? '#dc2626' : '#111827' }}>
                        {stock}
                      </span>
                      <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 4 }}>{p.unit}</span>
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#00a884' }} className="mono">
                      {fmt(p.price)}
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right', color: '#6b7280' }} className="mono">
                      {p.minLevel} {p.unit}
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#374151' }} className="mono">
                      {fmt(stock * p.cost)}
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4,
                        background: isLow ? '#fee2e2' : '#ecfdf5',
                        color: isLow ? '#991b1b' : '#047857'
                      }}>
                        {isLow ? '⚠ Chạm đáy' : '✓ Đủ hàng'}
                      </span>
                    </td>

                    <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        {!isStoreView ? (
                          <button
                            onClick={() => setModalAction({
                              type: 'transferToStore',
                              item: { id: p.id, name: p.name, unit: p.unit, currentStock: p.warehouseStock, isReadyProduct: true }
                            })}
                            style={{
                              background: '#00a884', color: '#fff', border: 'none', borderRadius: 5,
                              padding: '4px 9px', fontSize: 11.5, fontWeight: 600, cursor: 'pointer'
                            }}
                          >
                            ↗ Chuyển đến Cửa hàng
                          </button>
                        ) : (
                          <>
                            <button
                              onClick={() => setModalAction({
                                type: 'storeRequest',
                                item: { id: p.id, name: p.name, unit: p.unit, currentStock: stock, isReadyProduct: true }
                              })}
                              style={{
                                background: isLow ? '#0284c7' : '#f0f9ff',
                                color: isLow ? '#fff' : '#0369a1',
                                border: '1px solid #bae6fd',
                                borderRadius: 5, padding: '4px 8px', fontSize: 11.5, fontWeight: 600, cursor: 'pointer'
                              }}
                              title="Yêu cầu Kho tổng bổ sung"
                            >
                              + Yêu cầu cấp
                            </button>

                            <button
                              onClick={() => setModalAction({
                                type: 'returnToWarehouse',
                                item: { id: p.id, name: p.name, unit: p.unit, currentStock: stock, isReadyProduct: true }
                              })}
                              style={{
                                background: '#fff', color: '#7c3aed', border: '1px solid #ddd6fe',
                                borderRadius: 5, padding: '4px 8px', fontSize: 11.5, fontWeight: 500, cursor: 'pointer'
                              }}
                              title="Hàng cận date, dư thừa hoặc lỗi gửi trả về Kho tổng"
                            >
                              ↩ Trả về Kho
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div style={{ padding: '10px 14px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fafbfc' }}>
          <span style={{ fontSize: 11.5, color: '#6b7280' }}>
            Hiển thị {viewType === 'ingredients' ? filteredIngredients.length : filteredReadyProducts.length} mặt hàng
          </span>
          <div style={{ fontSize: 12, color: '#374151' }}>
            Tổng vốn lưu kho: <strong className="mono" style={{ color: '#00a884' }}>{fmt(totalValuation)}</strong>
          </div>
        </div>
      </div>

      {/* =========================================================
          MODAL: THAO TÁC ĐIỀU CHUYỂN / TRẢ HÀNG / YÊU CẦU CẤP
      ========================================================= */}
      {modalAction && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setModalAction(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>
                  {modalAction.type === 'transferToStore' && '↗ Lập Lệnh Chuyển Hàng Đến Cơ Sở'}
                  {modalAction.type === 'storeRequest' && '+ Yêu Cầu Cấp Hàng Từ Kho Tổng'}
                  {modalAction.type === 'returnToWarehouse' && '↩ Lập Phiếu Trả Hàng Về Kho Tổng'}
                </h3>
                <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 1 }}>
                  Mặt hàng: <strong style={{ color: '#111827' }}>{modalAction.item.name}</strong>
                </div>
              </div>
              <button onClick={() => setModalAction(null)} style={{ background: 'none', border: 'none', fontSize: 18, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '16px 18px', display: 'grid', gap: 12 }}>
              
              {/* Nếu là Chuyển hàng từ Kho tổng -> Chọn Cơ sở đích */}
              {modalAction.type === 'transferToStore' && (
                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>Chọn Cửa hàng tiếp nhận *</label>
                  <select
                    value={targetStoreId}
                    onChange={e => setTargetStoreId(Number(e.target.value))}
                    style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff' }}
                  >
                    {stores.filter(s => s.type === 'retail').map(s => (
                      <option key={s.id} value={s.id}>🏬 {s.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Thông tin tồn kho đối soát */}
              <div style={{ background: '#f8fafc', padding: '8px 12px', borderRadius: 6, border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ color: '#64748b' }}>Tồn khả dụng hiện tại:</span>
                <strong style={{ color: '#111827' }}>{modalAction.item.currentStock} {modalAction.item.unit}</strong>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>
                  {modalAction.type === 'transferToStore' && 'Số lượng điều chuyển *'}
                  {modalAction.type === 'storeRequest' && 'Số lượng đề xuất cấp thêm *'}
                  {modalAction.type === 'returnToWarehouse' && 'Số lượng hoàn trả *'}
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="number"
                    min="0.1"
                    step="0.5"
                    value={actionQty}
                    onChange={e => setActionQty(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 5, fontWeight: 700 }}
                  />
                  <span style={{ fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap' }}>{modalAction.item.unit}</span>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>
                  {modalAction.type === 'returnToWarehouse' ? 'Lý do hoàn trả *' : 'Ghi chú điều chuyển'}
                </label>
                <input
                  type="text"
                  placeholder={modalAction.type === 'returnToWarehouse' ? 'VD: Bao bì móp méo, hàng cận date, dư thừa ca...' : 'Ghi chú vận chuyển...'}
                  value={actionNote}
                  onChange={e => setActionNote(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5 }}
                />
              </div>
            </div>

            <div style={{ padding: '10px 18px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 6, background: '#fafbfc' }}>
              <button
                type="button"
                onClick={() => setModalAction(null)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '5px 12px', borderRadius: 5, fontSize: 12, cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                style={{
                  border: 'none',
                  background: modalAction.type === 'returnToWarehouse' ? '#7c3aed' : '#00a884',
                  color: '#fff',
                  padding: '5px 14px',
                  borderRadius: 5,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {modalAction.type === 'transferToStore' && 'Xác nhận Chuyển hàng'}
                {modalAction.type === 'storeRequest' && 'Gửi Yêu cầu cấp'}
                {modalAction.type === 'returnToWarehouse' && 'Xác nhận Trả về Kho'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}