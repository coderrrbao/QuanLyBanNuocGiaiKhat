import { useEffect, useState } from 'react'
import { useToast } from '../components/ToastProvider'
import { counterInventory, inventory } from '../lib/api'
import type { InventoryStockRecord } from '../lib/api/inventory'
import type { CounterInventoryBatchRecord, CounterInventoryStockRecord } from '../lib/api/counterInventory'

function fmt(n: number) {
  return n.toLocaleString('vi-VN') + '₫'
}

export type ItemType = 'INGREDIENT' | 'PRODUCT'
export type StorageLocation = 'backStorage' | 'counter' | 'exportLog'

export interface InventoryItem {
  id: string
  itemId: number
  code: string
  name: string
  type: ItemType
  unit: string
  category: string
  backStorageStock: number // Tồn Kho Cửa Hàng (inventory_batch)
  counterStock: number     // Tồn Kho Quầy Bar (counter_inventory)
  minThresholdBack: number // Định mức an toàn Kho Cửa Hàng
  minThresholdCounter: number // Định mức an toàn Kho Quầy
  unitCost: number         // Giá vốn đơn vị (unit_cost)
  backStorageValue: number
  counterStockValue: number
  retailPrice?: number     // Giá bán niêm yết (cho SP bán sẵn)
}

export interface CounterExportLog {
  id: number
  exportCode: string
  batchCode: string
  itemName: string
  type: ItemType
  unit: string
  quantity: number
  exportTime: string
}

interface Props {
  branchId: number
  branchName?: string
  onAudit?: () => void
  readOnly?: boolean
}

function itemKey(type: ItemType, id: number) {
  return `${type}:${id}`
}

function toNumber(value: number | string | null | undefined) {
  return Number(value ?? 0)
}

function sumCounterStock(records: CounterInventoryStockRecord[]) {
  const totals = new Map<string, { quantity: number; value: number }>()
  records.forEach(record => {
    const itemId = record.productId ?? record.ingredientId
    if (itemId === null) return
    const key = itemKey(record.itemType, itemId)
    const existing = totals.get(key) ?? { quantity: 0, value: 0 }
    totals.set(key, {
      quantity: existing.quantity + toNumber(record.remainingQuantity),
      value: existing.value + toNumber(record.inventoryValue),
    })
  })
  return totals
}

function mapCounterLog(record: CounterInventoryBatchRecord): CounterExportLog {
  return {
    id: record.counterId,
    exportCode: `CI-${record.counterId}`,
    batchCode: record.batchCode,
    itemName: record.itemName,
    type: record.itemType,
    unit: record.unit,
    quantity: toNumber(record.exportedQuantity),
    exportTime: record.createdAt,
  }
}

export default function ShopStock({ branchId, branchName = '', onAudit, readOnly = false }: Props) {
  const showToast = useToast()

  // 1. Tab Khu vực Kho (Kho Cửa Hàng vs Kho Quầy vs Nhật Ký Xuất Nội Bộ)
  const [locationTab, setLocationTab] = useState<StorageLocation>('backStorage')
  
  // 2. Tab Phân Loại Hàng (Dùng TAB trực quan thay cho Dropdown Select)
  const [itemTypeTab, setItemTypeTab] = useState<ItemType>('INGREDIENT')

  // Search & Filter state
  const [search, setSearch] = useState('')
  const [onlyLowStock, setOnlyLowStock] = useState(false)

  // Data state
  const [items, setItems] = useState<InventoryItem[]>([])
  const [exportLogs, setExportLogs] = useState<CounterExportLog[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  // Modal Xuất Hàng từ Kho Cửa Hàng -> Kho Quầy Bar
  const [isExportModalOpen, setIsExportModalOpen] = useState(false)
  const [selectedItemForExport, setSelectedItemForExport] = useState<InventoryItem | null>(null)
  const [exportQty, setExportQty] = useState('1')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      inventory.findStock(branchId),
      counterInventory.findStock(branchId),
      counterInventory.findBatches(branchId),
    ])
      .then(([backStorageRows, counterStockRows, counterBatchRows]) => {
        if (!active) return
        const counterTotals = sumCounterStock(counterStockRows)
        const nextItems = backStorageRows.flatMap((row: InventoryStockRecord): InventoryItem[] => {
          const itemId = row.productId ?? row.ingredientId
          if (itemId === null) return []
          const totals = counterTotals.get(itemKey(row.itemType, itemId))
          return [{
            id: itemKey(row.itemType, itemId),
            itemId,
            code: row.itemCode,
            name: row.itemName,
            type: row.itemType,
            unit: row.unit,
            category: row.categoryName,
            backStorageStock: toNumber(row.remainingQuantity),
            counterStock: totals?.quantity ?? 0,
            minThresholdBack: toNumber(row.minThreshold),
            minThresholdCounter: toNumber(row.minThreshold),
            unitCost: toNumber(row.averageUnitCost),
            backStorageValue: toNumber(row.inventoryValue),
            counterStockValue: totals?.value ?? 0,
            retailPrice: row.retailPrice === null ? undefined : toNumber(row.retailPrice),
          }]
        })
        setItems(nextItems)
        setExportLogs(counterBatchRows.map(mapCounterLog))
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được tồn kho cửa hàng và quầy.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [branchId, reloadKey])

  // --------------------------------------------------------------------
  // TÍNH TOÁN KPI TỒN KHO 2 TẦNG
  // --------------------------------------------------------------------
  const backStorageValuation = items.reduce((sum, item) => sum + item.backStorageValue, 0)
  const counterValuation = items.reduce((sum, item) => sum + item.counterStockValue, 0)

  const lowBackStorageCount = items.filter(i => i.minThresholdBack > 0 && i.backStorageStock <= i.minThresholdBack).length
  const lowCounterCount = items.filter(i => i.minThresholdCounter > 0 && i.counterStock <= i.minThresholdCounter).length

  // Danh sách mặt hàng được lọc
  const filteredItems = items.filter(i => {
    if (i.type !== itemTypeTab) return false
    
    const matchSearch = i.name.toLowerCase().includes(search.toLowerCase()) || i.code.toLowerCase().includes(search.toLowerCase())
    if (!matchSearch) return false

    if (onlyLowStock) {
      const stock = locationTab === 'backStorage' ? i.backStorageStock : i.counterStock
      const minLevel = locationTab === 'backStorage' ? i.minThresholdBack : i.minThresholdCounter
      if (minLevel <= 0 || stock > minLevel) return false
    }

    return true
  })

  // Đếm badge trên Tab Cấp 2
  const ingredientCount = items.filter(i => i.type === 'INGREDIENT').length
  const productCount = items.filter(i => i.type === 'PRODUCT').length
  const firstAvailableItem = items.find(item => item.backStorageStock > 0) ?? null

  const openExportModal = (item: InventoryItem) => {
    setError('')
    setSelectedItemForExport(item)
    setExportQty('1')
    setIsExportModalOpen(true)
  }

  // Cấp hàng từ kho cửa hàng sang quầy theo FEFO ở backend.
  const handleExportToCounter = async () => {
    if (!selectedItemForExport) return
    const qty = Number(exportQty)
    if (!Number.isFinite(qty) || qty <= 0 || Math.round(qty * 100) !== qty * 100) {
      setError('Số lượng phải lớn hơn 0 và tối đa 2 chữ số thập phân.')
      return
    }
    if (qty > selectedItemForExport.backStorageStock) {
      setError(`Kho cửa hàng chỉ còn ${selectedItemForExport.backStorageStock} ${selectedItemForExport.unit}.`)
      return
    }

    setSubmitting(true)
    setError('')
    try {
      await counterInventory.exportToCounter({
        branchId,
        itemType: selectedItemForExport.type,
        itemId: selectedItemForExport.itemId,
        quantity: qty,
      })
      showToast(`Đã xuất ${qty.toLocaleString('vi-VN')} ${selectedItemForExport.unit} ${selectedItemForExport.name} ra kho quầy.`)
      setIsExportModalOpen(false)
      setSelectedItemForExport(null)
      setExportQty('1')
      setReloadKey(value => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không cấp được hàng ra quầy.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ padding: '20px 28px', color: '#1f2937', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      
      {/* 1. Header & Nút Thao Tác */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>🏬</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1 style={{ fontSize: 20, fontWeight: 700, color: '#0f172a', margin: 0 }}>Quản Lý Kho Cửa Hàng & Kho Quầy Bar</h1>
                <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '2px 9px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
                  {branchName}
                </span>
              </div>
              <p style={{ fontSize: 12.5, color: '#64748b', margin: '3px 0 0' }}>
                Quản lý kho nội bộ 2 tầng: Kho tổng lưu trữ (Back-Storage) và Kho pha chế/bán trực tiếp tại quầy (Front-Bar)
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {onAudit && (
            <button
              onClick={onAudit}
              style={{ padding: '8px 14px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#1e293b', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
            >
              📋 Kiểm Kê Chi Nhánh
            </button>
          )}
          {!readOnly && (
            <button
              disabled={loading || firstAvailableItem === null}
              onClick={() => firstAvailableItem && openExportModal(firstAvailableItem)}
              style={{ padding: '8px 14px', fontSize: 12.5, border: 'none', borderRadius: 6, background: '#00a884', color: '#fff', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 2px 4px rgba(0,168,132,0.2)' }}
            >
              ⚡ Xuất Hàng Ra Quầy Bar
            </button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" style={{ color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '9px 12px' }}>
          {error}
          <button type="button" onClick={() => setReloadKey(value => value + 1)} style={{ marginLeft: 10 }}>Tải lại dữ liệu</button>
        </p>
      )}
      {loading && <p role="status" style={{ color: '#64748b' }}>Đang tải tồn kho chi nhánh...</p>}

      {/* 2. KPI Cards - Tổng quan Tồn kho 2 Tầng */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 18 }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 16px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Vốn Kho Cửa Hàng (Back-Storage)</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>{fmt(backStorageValuation)}</div>
          <div style={{ fontSize: 11.5, color: lowBackStorageCount > 0 ? '#dc2626' : '#64748b' }}>
            {lowBackStorageCount > 0 ? `⚠ ${lowBackStorageCount} mặt hàng sắp hết kho lưu trữ` : '✓ Kho tổng đủ nguồn hàng'}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 16px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Vốn Kho Quầy Bar (Front-Bar)</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: '#00a884', margin: '4px 0 2px' }}>{fmt(counterValuation)}</div>
          <div style={{ fontSize: 11.5, color: lowCounterCount > 0 ? '#b91c1c' : '#047857' }}>
            {lowCounterCount > 0 ? `⚠ ${lowCounterCount} mặt hàng tại quầy cần cấp thêm` : '✓ Sẵn sàng pha chế & bán hàng'}
          </div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 16px', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Lô hàng đã cấp quầy</div>
          <div style={{ fontSize: 21, fontWeight: 800, color: '#0284c7', margin: '4px 0 2px' }}>{exportLogs.length} lô cấp</div>
          <div style={{ fontSize: 11.5, color: '#64748b' }}>Theo các dòng tồn kho quầy trong DB</div>
        </div>
      </div>

      {/* 3. TAB CẤP 1: CHỌN KHU VỰC KHO */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <button
          onClick={() => setLocationTab('backStorage')}
          style={{
            flex: 1, padding: '10px 16px', borderRadius: 8, border: locationTab === 'backStorage' ? '2px solid #00a884' : '1px solid #cbd5e1',
            background: locationTab === 'backStorage' ? '#ecfdf5' : '#fff',
            color: locationTab === 'backStorage' ? '#047857' : '#475569',
            fontWeight: 700, fontSize: 13.5, cursor: 'pointer', textAlign: 'left',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}
        >
          <div>
            <div>📦 KHO CỬA HÀNG (BACK-STORAGE)</div>
            <div style={{ fontSize: 11, fontWeight: 400, color: '#64748b', marginTop: 2 }}>Lưu trữ lô hàng nguyên liệu & hàng lưu kho</div>
          </div>
          {lowBackStorageCount > 0 && (
            <span style={{ background: '#fee2e2', color: '#991b1b', padding: '2px 8px', borderRadius: 9999, fontSize: 11 }}>
              ⚠ {lowBackStorageCount} sắp hết
            </span>
          )}
        </button>

        <button
          onClick={() => setLocationTab('counter')}
          style={{
            flex: 1, padding: '10px 16px', borderRadius: 8, border: locationTab === 'counter' ? '2px solid #00a884' : '1px solid #cbd5e1',
            background: locationTab === 'counter' ? '#ecfdf5' : '#fff',
            color: locationTab === 'counter' ? '#047857' : '#475569',
            fontWeight: 700, fontSize: 13.5, cursor: 'pointer', textAlign: 'left',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}
        >
          <div>
            <div>☕ KHO QUẦY BAR (FRONT-BAR)</div>
            <div style={{ fontSize: 11, fontWeight: 400, color: '#64748b', marginTop: 2 }}>Trực tiếp dùng pha chế & bán sẵn cho khách</div>
          </div>
          {lowCounterCount > 0 && (
            <span style={{ background: '#fee2e2', color: '#991b1b', padding: '2px 8px', borderRadius: 9999, fontSize: 11 }}>
              ⚠ {lowCounterCount} cần cấp thêm
            </span>
          )}
        </button>

        <button
          onClick={() => setLocationTab('exportLog')}
          style={{
            padding: '10px 18px', borderRadius: 8, border: locationTab === 'exportLog' ? '2px solid #0284c7' : '1px solid #cbd5e1',
            background: locationTab === 'exportLog' ? '#f0f9ff' : '#fff',
            color: locationTab === 'exportLog' ? '#0369a1' : '#475569',
            fontWeight: 700, fontSize: 13, cursor: 'pointer'
          }}
        >
          📜 LỊCH SỬ LÔ QUẦY
        </button>
      </div>

      {/* 4. TAB CẤP 2: NGUYÊN LIỆU VS SẢN PHẨM BÁN SẴN */}
      {locationTab !== 'exportLog' && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10, background: '#f8fafc', padding: 8, borderRadius: 8, border: '1px solid #e2e8f0' }}>
          
          <div style={{ display: 'flex', gap: 6, background: '#e2e8f0', padding: 3, borderRadius: 6 }}>
            <button
              onClick={() => setItemTypeTab('INGREDIENT')}
              style={{
                border: 'none',
                background: itemTypeTab === 'INGREDIENT' ? '#fff' : 'transparent',
                color: itemTypeTab === 'INGREDIENT' ? '#0f172a' : '#64748b',
                padding: '7px 16px', borderRadius: 5, fontSize: 12.5,
                fontWeight: itemTypeTab === 'INGREDIENT' ? 700 : 500, cursor: 'pointer',
                boxShadow: itemTypeTab === 'INGREDIENT' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                display: 'flex', alignItems: 'center', gap: 6
              }}
            >
              <span>☕ Nguyên Liệu Pha Chế</span>
              <span style={{ fontSize: 11, background: itemTypeTab === 'INGREDIENT' ? '#eff6ff' : '#cbd5e1', color: itemTypeTab === 'INGREDIENT' ? '#1d4ed8' : '#475569', padding: '1px 6px', borderRadius: 9999 }}>
                {ingredientCount}
              </span>
            </button>

            <button
              onClick={() => setItemTypeTab('PRODUCT')}
              style={{
                border: 'none',
                background: itemTypeTab === 'PRODUCT' ? '#fff' : 'transparent',
                color: itemTypeTab === 'PRODUCT' ? '#0f172a' : '#64748b',
                padding: '7px 16px', borderRadius: 5, fontSize: 12.5,
                fontWeight: itemTypeTab === 'PRODUCT' ? 700 : 500, cursor: 'pointer',
                boxShadow: itemTypeTab === 'PRODUCT' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                display: 'flex', alignItems: 'center', gap: 6
              }}
            >
              <span>🥐 Sản Phẩm Bán Sẵn / Bánh</span>
              <span style={{ fontSize: 11, background: itemTypeTab === 'PRODUCT' ? '#fef3c7' : '#cbd5e1', color: itemTypeTab === 'PRODUCT' ? '#b45309' : '#475569', padding: '1px 6px', borderRadius: 9999 }}>
                {productCount}
              </span>
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              onClick={() => setOnlyLowStock(!onlyLowStock)}
              style={{
                padding: '6px 12px', fontSize: 12, border: onlyLowStock ? '1px solid #ef4444' : '1px solid #cbd5e1',
                background: onlyLowStock ? '#fee2e2' : '#fff', color: onlyLowStock ? '#991b1b' : '#475569',
                borderRadius: 6, fontWeight: 600, cursor: 'pointer'
              }}
            >
              {onlyLowStock ? '⚠ Đang chỉ lọc hàng chạm đáy' : '⚠ Chỉ hiện mặt hàng chạm đáy'}
            </button>

            <input
              type="search"
              placeholder="Tìm tên mặt hàng, mã..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: 210, padding: '6px 10px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
            />
          </div>
        </div>
      )}

      {/* 5. DỮ LIỆU BẢNG VÀ CHI TIẾT */}

      {/* BẢNG KHO CỬA HÀNG (BACK-STORAGE) */}
      {locationTab === 'backStorage' && (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '10px 14px' }}>MÃ & TÊN MẶT HÀNG</th>
                <th style={{ padding: '10px 14px' }}>ĐVT</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>TỒN KHO CỬA HÀNG</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>TỒN QUẦY ĐANG CÓ</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>ĐỊNH MỨC CHI NHÁNH</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>VỐN LƯU KHO</th>
                <th style={{ padding: '10px 14px', textAlign: 'center' }}>TRẠNG THÁI</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px 14px', color: '#94a3b8' }}>
                    Không tìm thấy mặt hàng phù hợp trong Kho Cửa Hàng
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const isLow = item.minThresholdBack > 0 && item.backStorageStock <= item.minThresholdBack
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9', background: isLow ? '#fffbfb' : 'transparent' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>Mã: {item.code} | Danh mục: {item.category}</div>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#475569' }}>{item.unit}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, fontSize: 13, color: isLow ? '#dc2626' : '#0f172a' }}>
                        {item.backStorageStock} {item.unit}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#64748b' }}>
                        {item.counterStock} {item.unit}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#64748b' }}>
                        {item.minThresholdBack} {item.unit}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#334155' }}>
                        {fmt(item.backStorageValue)}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                          background: isLow ? '#fee2e2' : '#dcfce7',
                          color: isLow ? '#991b1b' : '#15803d'
                        }}>
                          {isLow ? '⚠ Sắp hết' : '✓ An toàn'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        {!readOnly && (
                          <button
                            disabled={loading || item.backStorageStock <= 0}
                            onClick={() => openExportModal(item)}
                            style={{ padding: '4px 10px', fontSize: 11.5, background: '#00a884', color: '#fff', border: 'none', borderRadius: 4, fontWeight: 600, cursor: 'pointer' }}
                          >
                            ⚡ Xuất Ra Quầy
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* BẢNG KHO QUẦY BAR (FRONT-BAR) */}
      {locationTab === 'counter' && (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '10px 14px' }}>MÃ & TÊN MẶT HÀNG</th>
                <th style={{ padding: '10px 14px' }}>ĐVT</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>TỒN THỰC TẾ TẠI QUẦY</th>
                {itemTypeTab === 'PRODUCT' && (
                  <th style={{ padding: '10px 14px', textAlign: 'right' }}>GIÁ BÁN NIÊM YẾT</th>
                )}
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>ĐỊNH MỨC CHI NHÁNH</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>VỐN TỒN QUẦY</th>
                <th style={{ padding: '10px 14px', textAlign: 'center' }}>VẬN HÀNH PA CHẾ</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>THAO TÁC</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '24px 14px', color: '#94a3b8' }}>
                    Không tìm thấy mặt hàng phù hợp tại Kho Quầy Bar
                  </td>
                </tr>
              ) : (
                filteredItems.map(item => {
                  const isLowCounter = item.minThresholdCounter > 0 && item.counterStock <= item.minThresholdCounter
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9', background: isLowCounter ? '#fffbfb' : 'transparent' }}>
                      <td style={{ padding: '10px 14px' }}>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{item.name}</div>
                        <div style={{ fontSize: 11, color: '#94a3b8' }}>Mã: {item.code} | Danh mục: {item.category}</div>
                      </td>
                      <td style={{ padding: '10px 14px', color: '#475569' }}>{item.unit}</td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, fontSize: 13.5, color: isLowCounter ? '#dc2626' : '#00a884' }}>
                        {item.counterStock} {item.unit}
                      </td>
                      {itemTypeTab === 'PRODUCT' && (
                        <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#00a884' }}>
                          {item.retailPrice === undefined ? '—' : fmt(item.retailPrice)}
                        </td>
                      )}
                      <td style={{ padding: '10px 14px', textAlign: 'right', color: '#64748b' }}>
                        {item.minThresholdCounter} {item.unit}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 600, color: '#334155' }}>
                        {fmt(item.counterStockValue)}
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                          background: isLowCounter ? '#fee2e2' : '#ecfdf5',
                          color: isLowCounter ? '#991b1b' : '#047857'
                        }}>
                          {isLowCounter ? '⚠ Cần cấp thêm' : '✓ Sẵn sàng'}
                        </span>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        {!readOnly && isLowCounter && item.backStorageStock > 0 && (
                          <button
                            onClick={() => openExportModal(item)}
                            style={{ padding: '4px 9px', fontSize: 11.5, background: '#0284c7', color: '#fff', border: 'none', borderRadius: 4, fontWeight: 600, cursor: 'pointer' }}
                          >
                            + Lấy Từ Kho Sau
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* BẢNG LÔ ĐƯỢC GHI NHẬN TRONG KHO QUẦY */}
      {locationTab === 'exportLog' && (
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', textAlign: 'left' }}>
                <th style={{ padding: '10px 14px' }}>MÃ LÔ QUẦY</th>
                <th style={{ padding: '10px 14px' }}>LÔ NGUỒN</th>
                <th style={{ padding: '10px 14px' }}>MẶT HÀNG XUẤT</th>
                <th style={{ padding: '10px 14px' }}>LOẠI MẶT HÀNG</th>
                <th style={{ padding: '10px 14px', textAlign: 'right' }}>SỐ LƯỢNG XUẤT</th>
                <th style={{ padding: '10px 14px' }}>THỜI GIAN XUẤT</th>
              </tr>
            </thead>
            <tbody>
              {exportLogs.map(log => (
                <tr key={log.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '10px 14px', fontWeight: 700, color: '#0f172a' }}>{log.exportCode}</td>
                  <td style={{ padding: '10px 14px', color: '#475569' }}>{log.batchCode}</td>
                  <td style={{ padding: '10px 14px', fontWeight: 600, color: '#334155' }}>{log.itemName}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{ fontSize: 11, padding: '2px 6px', borderRadius: 4, background: log.type === 'INGREDIENT' ? '#eff6ff' : '#fef3c7', color: log.type === 'INGREDIENT' ? '#1d4ed8' : '#b45309' }}>
                      {log.type === 'INGREDIENT' ? '☕ Nguyên liệu' : '🥐 Sản phẩm'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: '#00a884' }}>
                    {log.quantity} {log.unit}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#64748b' }}>{new Date(log.exportTime).toLocaleString('vi-VN')}</td>
                </tr>
              ))}
              {!loading && exportLogs.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px 14px', color: '#94a3b8' }}>Chưa có lô nào được cấp ra quầy.</td></tr>
              )}
              {loading && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '24px 14px', color: '#94a3b8' }}>Đang tải lịch sử cấp quầy...</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL: XUẤT HÀNG TỪ KHO CỬA HÀNG RA KHO QUẦY BAR */}
      {isExportModalOpen && selectedItemForExport && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999 }}>
          <div style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 440, boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#0f172a' }}>⚡ Xuất Hàng Từ Kho Cửa Hàng Ra Quầy Bar</h3>
              <button onClick={() => setIsExportModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: 18, color: '#94a3b8', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: 18, display: 'grid', gap: 12 }}>
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Mặt Hàng Xuất *</label>
                <select
                  value={selectedItemForExport.id}
                  onChange={e => setSelectedItemForExport(items.find(i => i.id === e.target.value) || null)}
                  style={{ width: '100%', padding: '7px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6 }}
                >
                  {items.filter(i => i.backStorageStock > 0).map(i => (
                    <option key={i.id} value={i.id}>
                      {i.name} (Tồn kho: {i.backStorageStock} {i.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ background: '#f8fafc', padding: 12, borderRadius: 6, border: '1px solid #e2e8f0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 12 }}>
                <div>Tồn Kho Cửa Hàng: <strong style={{ color: '#0f172a' }}>{selectedItemForExport.backStorageStock} {selectedItemForExport.unit}</strong></div>
                <div>Tồn Quầy Hiện Tại: <strong style={{ color: '#00a884' }}>{selectedItemForExport.counterStock} {selectedItemForExport.unit}</strong></div>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#475569', display: 'block', marginBottom: 4 }}>Số Lượng Xuất Ra Quầy Bar *</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={exportQty}
                    onChange={e => setExportQty(e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, fontWeight: 700, border: '1px solid #cbd5e1', borderRadius: 6 }}
                  />
                  <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>{selectedItemForExport.unit}</span>
                </div>
              </div>
              {error && <p role="alert" style={{ margin: 0, color: '#b91c1c', fontSize: 12 }}>{error}</p>}
            </div>

            <div style={{ padding: '12px 18px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" disabled={submitting} onClick={() => setIsExportModalOpen(false)} style={{ padding: '6px 12px', border: '1px solid #cbd5e1', background: '#fff', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}>Hủy</button>
              <button type="button" disabled={submitting} onClick={() => void handleExportToCounter()} style={{ padding: '6px 16px', border: 'none', background: '#00a884', color: '#fff', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>{submitting ? 'Đang cấp...' : 'Xác Nhận Xuất Quầy'}</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}