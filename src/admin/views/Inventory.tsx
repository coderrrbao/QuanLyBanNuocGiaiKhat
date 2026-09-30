import { useState, useMemo } from 'react'
import { ingredients, stores } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

type ItemType = 'INGREDIENT' | 'PRODUCT'

type AuditCatalogItem = {
  id: string
  code: string
  name: string
  type: ItemType
  unit: string
  cost: number
  category: string
  systemStockWarehouse: number
  systemStockStore: number
}

const catalogItems: AuditCatalogItem[] = [
  ...ingredients.map(i => ({
    id: `ING-${i.id}`,
    code: `ING00${i.id}`,
    name: i.name,
    type: 'INGREDIENT' as ItemType,
    unit: i.unit,
    cost: i.cost,
    category: 'Nguyên liệu pha chế',
    systemStockWarehouse: i.warehouseStock,
    systemStockStore: i.shopStock,
  })),
  {
    id: 'PRD-01',
    code: 'PRD001',
    name: 'Nước suối Aquafina 500ml',
    type: 'PRODUCT',
    unit: 'Chai',
    cost: 4000,
    category: 'Sản phẩm đóng chai',
    systemStockWarehouse: 240,
    systemStockStore: 48,
  },
  {
    id: 'PRD-02',
    code: 'PRD002',
    name: 'Bánh Mousse Cacao',
    type: 'PRODUCT',
    unit: 'Cái',
    cost: 18000,
    category: 'Bánh ngọt tươi',
    systemStockWarehouse: 0,
    systemStockStore: 12,
  },
  {
    id: 'PRD-03',
    code: 'PRD003',
    name: 'Bánh Croissant Bơ Tỏi',
    type: 'PRODUCT',
    unit: 'Cái',
    cost: 15000,
    category: 'Bánh ngọt tươi',
    systemStockWarehouse: 20,
    systemStockStore: 8,
  },
  {
    id: 'PRD-04',
    code: 'PRD004',
    name: 'Hạt điều rang muối đóng lon',
    type: 'PRODUCT',
    unit: 'Lon',
    cost: 28000,
    category: 'Snack ăn kèm',
    systemStockWarehouse: 60,
    systemStockStore: 15,
  },
]

type SelectedAuditItem = {
  item: AuditCatalogItem
  actualStock: number
  reason: string
}

export type AuditReceiptItem = {
  itemId: string
  itemName: string
  itemType: ItemType
  unit: string
  cost: number
  systemQty: number
  actualQty: number
  diffQty: number
  diffValue: number
  reason: string
}

export type AuditReceipt = {
  id: string
  code: string
  date: string
  time: string
  scopeType: 'warehouse' | 'store'
  branchId: number | null
  branchName: string
  creatorName: string
  status: 'COMPLETED' | 'DRAFT'
  totalItems: number
  diffItemsCount: number
  totalLossValue: number
  note: string
  items: AuditReceiptItem[]
}

const initialReceipts: AuditReceipt[] = [
  {
    id: 'AUD-001',
    code: 'KK20260905-01',
    date: '2026-09-05',
    time: '22:15',
    scopeType: 'store',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    creatorName: 'Trần Thị Mai (QL)',
    status: 'COMPLETED',
    totalItems: 4,
    diffItemsCount: 2,
    totalLossValue: 70000,
    note: 'Kiểm kê chốt tồn nguyên liệu cuối tuần',
    items: [
      { itemId: 'ING-1', itemName: 'Trà đào', itemType: 'INGREDIENT', unit: 'Kg', cost: 120000, systemQty: 8, actualQty: 7.5, diffQty: -0.5, diffValue: -60000, reason: 'Hao hụt tự nhiên khi ủ trà' },
      { itemId: 'ING-2', itemName: 'Sữa đặc', itemType: 'INGREDIENT', unit: 'Hộp', cost: 20000, systemQty: 15, actualQty: 14.5, diffQty: -0.5, diffValue: -10000, reason: 'Dính đáy hộp chưa vét hết' },
      { itemId: 'PRD-01', itemName: 'Nước suối Aquafina 500ml', itemType: 'PRODUCT', unit: 'Chai', cost: 4000, systemQty: 48, actualQty: 48, diffQty: 0, diffValue: 0, reason: '' },
      { itemId: 'PRD-02', itemName: 'Bánh Mousse Cacao', itemType: 'PRODUCT', unit: 'Cái', cost: 18000, systemQty: 12, actualQty: 12, diffQty: 0, diffValue: 0, reason: '' },
    ]
  },
  {
    id: 'AUD-002',
    code: 'KK20260904-02',
    date: '2026-09-04',
    time: '17:30',
    scopeType: 'warehouse',
    branchId: 1,
    branchName: 'Kho Tổng Trung Tâm',
    creatorName: 'Nguyễn Văn Chủ',
    status: 'COMPLETED',
    totalItems: 3,
    diffItemsCount: 0,
    totalLossValue: 0,
    note: 'Kiểm kê định kỳ lô hàng nước đóng lon',
    items: [
      { itemId: 'PRD-01', itemName: 'Nước suối Aquafina 500ml', itemType: 'PRODUCT', unit: 'Chai', cost: 4000, systemQty: 240, actualQty: 240, diffQty: 0, diffValue: 0, reason: '' },
      { itemId: 'PRD-03', itemName: 'Bánh Croissant Bơ Tỏi', itemType: 'PRODUCT', unit: 'Cái', cost: 15000, systemQty: 20, actualQty: 20, diffQty: 0, diffValue: 0, reason: '' },
      { itemId: 'PRD-04', itemName: 'Hạt điều rang muối đóng lon', itemType: 'PRODUCT', unit: 'Lon', cost: 28000, systemQty: 60, actualQty: 60, diffQty: 0, diffValue: 0, reason: '' },
    ]
  },
  {
    id: 'AUD-003',
    code: 'KK20260902-01',
    date: '2026-09-02',
    time: '21:00',
    scopeType: 'store',
    branchId: 3,
    branchName: 'Cơ sở 2 – P.Nhuận',
    creatorName: 'Đặng Thảo Vy (QL)',
    status: 'COMPLETED',
    totalItems: 2,
    diffItemsCount: 1,
    totalLossValue: 36000,
    note: 'Kiểm đếm bánh ngọt lưu ca tối',
    items: [
      { itemId: 'PRD-02', itemName: 'Bánh Mousse Cacao', itemType: 'PRODUCT', unit: 'Cái', cost: 18000, systemQty: 6, actualQty: 4, diffQty: -2, diffValue: -36000, reason: 'Làm rơi méo bánh lúc set tủ trưng bày' },
      { itemId: 'PRD-03', itemName: 'Bánh Croissant Bơ Tỏi', itemType: 'PRODUCT', unit: 'Cái', cost: 15000, systemQty: 4, actualQty: 4, diffQty: 0, diffValue: 0, reason: '' },
    ]
  }
]

export default function Inventory() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list')

  // State danh sách phiếu & bộ lọc
  const [receipts, setReceipts] = useState<AuditReceipt[]>(initialReceipts)
  const [filterHistoryScope, setFilterHistoryScope] = useState<string>('all')
  const [filterHistoryResult, setFilterHistoryResult] = useState<string>('all')
  const [filterHistoryStatus, setFilterHistoryStatus] = useState<string>('all')
  const [searchReceiptCode, setSearchReceiptCode] = useState<string>('')

  // BỘ LỌC NGÀY & TRẠNG THÁI NÚT ACTIVE
  const [startDate, setStartDate] = useState<string>('2026-09-01')
  const [endDate, setEndDate] = useState<string>('2026-09-30')
  const [activeQuickDate, setActiveQuickDate] = useState<'today' | '7days' | 'month' | 'all' | 'custom'>('month')

  const [viewReceipt, setViewReceipt] = useState<AuditReceipt | null>(null)

  // State tạo phiếu kiểm đếm
  const [targetScope, setTargetScope] = useState<'warehouse' | 'store'>('store')
  const [selectedBranchId, setSelectedBranchId] = useState<number>(2)
  const [auditDate, setAuditDate] = useState<string>(new Date().toISOString().slice(0, 10))
  const [auditNote, setAuditNote] = useState<string>('Kiểm kê định kỳ cuối ngày')
  const [searchCatalog, setSearchCatalog] = useState<string>('')
  const [filterCatalogType, setFilterCatalogType] = useState<string>('all')
  const [auditList, setAuditList] = useState<Record<string, SelectedAuditItem>>({})

  // Xử lý nút bấm nhanh ngày có hiệu ứng màu
  const handleQuickDate = (type: 'today' | '7days' | 'month' | 'all') => {
    setActiveQuickDate(type)
    const today = new Date()
    const todayStr = today.toISOString().slice(0, 10)
    
    if (type === 'today') {
      setStartDate(todayStr)
      setEndDate(todayStr)
    } else if (type === '7days') {
      const d7 = new Date()
      d7.setDate(d7.getDate() - 7)
      setStartDate(d7.toISOString().slice(0, 10))
      setEndDate(todayStr)
    } else if (type === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10)
      setStartDate(firstDay)
      setEndDate(todayStr)
    } else {
      setStartDate('')
      setEndDate('')
    }
  }

  // Khi người dùng bấm vào lịch "Từ ngày" -> Mặc định gán luôn "Đến ngày" trùng với ngày đó
  const handleStartDateChange = (val: string) => {
    setStartDate(val)
    setEndDate(val) // Tự động chọn luôn đến ngày đó
    setActiveQuickDate('custom')
  }

  const handleEndDateChange = (val: string) => {
    setEndDate(val)
    setActiveQuickDate('custom')
  }

  const getSystemQty = (item: AuditCatalogItem) => {
    return targetScope === 'warehouse' ? item.systemStockWarehouse : item.systemStockStore
  }

  const filteredCatalog = useMemo(() => {
    return catalogItems.filter(item => {
      const matchSearch = item.name.toLowerCase().includes(searchCatalog.toLowerCase()) || item.code.toLowerCase().includes(searchCatalog.toLowerCase())
      const matchType = filterCatalogType === 'all' || item.type === filterCatalogType
      return matchSearch && matchType
    })
  }, [searchCatalog, filterCatalogType])

  const handleToggleSelectItem = (item: AuditCatalogItem) => {
    setAuditList(prev => {
      const next = { ...prev }
      if (next[item.id]) {
        delete next[item.id]
      } else {
        const sysQty = getSystemQty(item)
        next[item.id] = { item, actualStock: sysQty, reason: '' }
      }
      return next
    })
  }

  const handleSelectAllVisible = () => {
    setAuditList(prev => {
      const next = { ...prev }
      filteredCatalog.forEach(item => {
        if (!next[item.id]) {
          next[item.id] = { item, actualStock: getSystemQty(item), reason: '' }
        }
      })
      return next
    })
  }

  const handleChangeActual = (itemId: string, val: number) => {
    setAuditList(prev => {
      if (!prev[itemId]) return prev
      return { ...prev, [itemId]: { ...prev[itemId], actualStock: Math.max(0, val) } }
    })
  }

  const handleChangeReason = (itemId: string, reason: string) => {
    setAuditList(prev => {
      if (!prev[itemId]) return prev
      return { ...prev, [itemId]: { ...prev[itemId], reason } }
    })
  }

  const handleRemoveAuditItem = (itemId: string) => {
    setAuditList(prev => {
      const next = { ...prev }
      delete next[itemId]
      return next
    })
  }

  const auditArray = Object.values(auditList)
  const diffItems = auditArray.filter(i => {
    const sys = getSystemQty(i.item)
    return Math.abs(i.actualStock - sys) > 0.001
  })

  const totalLossValue = diffItems.reduce((acc, i) => {
    const sys = getSystemQty(i.item)
    const diff = i.actualStock - sys
    return diff < 0 ? acc + Math.abs(diff) * i.item.cost : acc
  }, 0)

  const handleSaveAudit = (isFinal: boolean) => {
    if (auditArray.length === 0) {
      alert('Vui lòng chọn ít nhất 1 mặt hàng vào phiếu kiểm kê!')
      return
    }

    const missingReason = diffItems.find(i => !i.reason.trim())
    if (isFinal && missingReason) {
      alert(`Mặt hàng "${missingReason.item.name}" bị chênh lệch. Vui lòng nhập lý do giải trình trước khi chốt phiếu!`)
      return
    }

    const branchNameVal = targetScope === 'warehouse' ? 'Kho Tổng Trung Tâm' : (stores.find(s => s.id === selectedBranchId)?.name || 'Cửa hàng')
    const receiptCode = `KK${auditDate.replace(/-/g, '')}-${String(receipts.length + 1).padStart(2, '0')}`

    const newReceipt: AuditReceipt = {
      id: `AUD-${Date.now()}`,
      code: receiptCode,
      date: auditDate,
      time: new Date().toTimeString().slice(0, 5),
      scopeType: targetScope,
      branchId: targetScope === 'warehouse' ? 1 : selectedBranchId,
      branchName: branchNameVal,
      creatorName: 'Nguyễn Văn Chủ',
      status: isFinal ? 'COMPLETED' : 'DRAFT',
      totalItems: auditArray.length,
      diffItemsCount: diffItems.length,
      totalLossValue,
      note: auditNote,
      items: auditArray.map(a => {
        const sys = getSystemQty(a.item)
        const diff = Math.round((a.actualStock - sys) * 100) / 100
        return {
          itemId: a.item.id,
          itemName: a.item.name,
          itemType: a.item.type,
          unit: a.item.unit,
          cost: a.item.cost,
          systemQty: sys,
          actualQty: a.actualStock,
          diffQty: diff,
          diffValue: diff * a.item.cost,
          reason: a.reason,
        }
      })
    }

    setReceipts([newReceipt, ...receipts])
    alert(`Đã lưu phiếu kiểm kê ${receiptCode} thành công!`)
    setAuditList({})
    setViewMode('list')
  }

  // Lọc phiếu kiểm kê
  const filteredReceipts = receipts.filter(r => {
    if (startDate && r.date < startDate) return false
    if (endDate && r.date > endDate) return false
    if (filterHistoryScope !== 'all') {
      if (filterHistoryScope === 'wh' && r.scopeType !== 'warehouse') return false
      if (filterHistoryScope !== 'wh' && r.branchId?.toString() !== filterHistoryScope) return false
    }
    if (filterHistoryResult === 'diff' && r.diffItemsCount === 0) return false
    if (filterHistoryResult === 'match' && r.diffItemsCount > 0) return false
    if (filterHistoryStatus !== 'all' && r.status !== filterHistoryStatus) return false
    if (searchReceiptCode && !r.code.toLowerCase().includes(searchReceiptCode.toLowerCase()) && !r.note.toLowerCase().includes(searchReceiptCode.toLowerCase())) return false
    return true
  })

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24 }}>📋</span>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>
              {viewMode === 'list' ? 'Hồ sơ Phiếu Kiểm kê Kho' : 'Lập Phiếu Kiểm đếm Mới'}
            </h1>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
            {viewMode === 'list' 
              ? 'Tra cứu, đối soát lịch sử chênh lệch tồn kho nguyên liệu và sản phẩm' 
              : 'Chọn mặt hàng cần đếm thực tế và ghi nhận giải trình chênh lệch'}
          </p>
        </div>

        <div>
          {viewMode === 'list' ? (
            <button
              onClick={() => setViewMode('create')}
              style={{
                background: 'linear-gradient(135deg, #00a884, #059669)',
                color: '#fff', border: 'none', borderRadius: 8,
                padding: '9px 18px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6,
                boxShadow: '0 2px 6px rgba(0, 168, 132, 0.25)',
                transition: 'all 0.15s ease'
              }}
            >
              <span style={{ fontSize: 16 }}>+</span> Tạo phiếu kiểm kê mới
            </button>
          ) : (
            <button
              onClick={() => setViewMode('list')}
              style={{
                background: '#fff', color: '#374151', border: '1px solid #d1d5db', borderRadius: 8,
                padding: '8px 16px', fontSize: 13, fontWeight: 500, cursor: 'pointer',
                transition: 'all 0.15s'
              }}
            >
              ← Quay lại danh sách phiếu
            </button>
          )}
        </div>
      </div>

      {/* =========================================================
          MẶC ĐỊNH: XEM DANH SÁCH & BỘ LỌC PHIẾU KIỂM KÊ
      ========================================================= */}
      {viewMode === 'list' && (
        <>
          {/* Thanh Bộ lọc nghiệp vụ tích hợp lọc ngày & hiệu ứng nút */}
          <div style={{
            background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10,
            padding: '16px 20px', marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 14,
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}>
            
            {/* Hàng 1: Bộ lọc ngày có nút đổi màu */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderBottom: '1px solid #f3f4f6', paddingBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>📅</span> Thời gian kiểm kê:
                </span>
                
                {/* Ô Từ ngày: khi chọn sẽ tự đồng bộ sang Đến ngày */}
                <input
                  type="date"
                  value={startDate}
                  onChange={e => handleStartDateChange(e.target.value)}
                  title="Chọn ngày bắt đầu (sẽ tự đặt ngày kết thúc trùng khớp)"
                  style={{
                    padding: '6px 10px', fontSize: 12.5, border: '1.5px solid #d1d5db',
                    borderRadius: 6, background: '#fff', color: '#111827', outline: 'none',
                    fontWeight: 500, cursor: 'pointer', transition: 'border-color 0.15s'
                  }}
                />
                
                <span style={{ color: '#9ca3af', fontSize: 12, fontWeight: 500 }}>đến</span>
                
                {/* Ô Đến ngày */}
                <input
                  type="date"
                  value={endDate}
                  onChange={e => handleEndDateChange(e.target.value)}
                  style={{
                    padding: '6px 10px', fontSize: 12.5, border: '1.5px solid #d1d5db',
                    borderRadius: 6, background: '#fff', color: '#111827', outline: 'none',
                    fontWeight: 500, cursor: 'pointer', transition: 'border-color 0.15s'
                  }}
                />
              </div>

              {/* Các nút bấm chọn nhanh có hiệu ứng đổi màu cực đẹp */}
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginLeft: 4 }}>
                {[
                  { id: 'today', label: 'Hôm nay' },
                  { id: '7days', label: '7 ngày qua' },
                  { id: 'month', label: 'Tháng này' },
                  { id: 'all', label: 'Tất cả' },
                ].map(btn => {
                  const isActive = activeQuickDate === btn.id
                  return (
                    <button
                      key={btn.id}
                      onClick={() => handleQuickDate(btn.id as any)}
                      style={{
                        padding: '5px 12px',
                        fontSize: 12,
                        fontWeight: isActive ? 600 : 500,
                        borderRadius: 6,
                        border: `1.5px solid ${isActive ? '#00a884' : '#e5e7eb'}`,
                        background: isActive ? '#00a884' : '#f8fafc',
                        color: isActive ? '#fff' : '#4b5563',
                        cursor: 'pointer',
                        boxShadow: isActive ? '0 2px 5px rgba(0, 168, 132, 0.2)' : 'none',
                        transition: 'all 0.18s cubic-bezier(0.4, 0, 0.2, 1)',
                      }}
                    >
                      {btn.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Hàng 2: Bộ lọc chi nhánh, kết quả đối soát & trạng thái */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Chi nhánh / Kho:</label>
                <select
                  value={filterHistoryScope}
                  onChange={e => setFilterHistoryScope(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
                >
                  <option value="all">Toàn bộ chi nhánh</option>
                  <option value="wh">📦 Kho Tổng Trung Tâm</option>
                  <option value="2">🏬 Cơ sở 1 – Q.1</option>
                  <option value="3">🏬 Cơ sở 2 – P.Nhuận</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Kết quả đối soát:</label>
                <select
                  value={filterHistoryResult}
                  onChange={e => setFilterHistoryResult(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
                >
                  <option value="all">Tất cả kết quả</option>
                  <option value="diff">⚠ Có chênh lệch (lệch sổ sách)</option>
                  <option value="match">✓ Khớp hoàn toàn 100%</option>
                </select>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Trạng thái:</label>
                <select
                  value={filterHistoryStatus}
                  onChange={e => setFilterHistoryStatus(e.target.value)}
                  style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="COMPLETED">Đã chốt cập nhật tồn</option>
                  <option value="DRAFT">Bản nháp</option>
                </select>
              </div>

              <input
                type="search"
                placeholder="Tìm mã phiếu, ghi chú..."
                value={searchReceiptCode}
                onChange={e => setSearchReceiptCode(e.target.value)}
                style={{ width: 190, padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
              />

              <div style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>
                Hiển thị <strong>{filteredReceipts.length}</strong> phiếu kiểm kê
              </div>
            </div>

          </div>

          {/* Bảng danh sách phiếu kiểm kê */}
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 840 }}>
              <thead>
                <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>MÃ PHIẾU / NGÀY LẬP</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐỊA ĐIỂM KIỂM KÊ</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>NGƯỜI LẬP</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>SỐ MẶT HÀNG</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>KẾT QUẢ ĐỐI SOÁT</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>THIỆT HẠI THIẾU</th>
                  <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TRẠNG THÁI</th>
                  <th style={{ padding: '12px 16px', textAlign: 'right', width: 100 }}></th>
                </tr>
              </thead>
              <tbody>
                {filteredReceipts.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: 48, textAlign: 'center', color: '#9ca3af' }}>
                      <span style={{ fontSize: 24, display: 'block', marginBottom: 6 }}>🔍</span>
                      Không có phiếu kiểm kê nào phù hợp với khoảng thời gian và điều kiện lọc đã chọn.
                    </td>
                  </tr>
                ) : (
                  filteredReceipts.map(r => (
                    <tr
                      key={r.id}
                      style={{ borderBottom: '1px solid #f3f4f6', transition: 'background-color 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = '#fcfdfe'}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#111827' }}>{r.code}</div>
                        <div style={{ fontSize: 11, color: '#6b7280' }}>{r.date} lúc {r.time}</div>
                      </td>

                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                          background: r.scopeType === 'warehouse' ? '#eff6ff' : '#fef3c7',
                          color: r.scopeType === 'warehouse' ? '#1d4ed8' : '#92400e',
                          border: r.scopeType === 'warehouse' ? '1px solid #bfdbfe' : '1px solid #fde68a',
                        }}>
                          {r.scopeType === 'warehouse' ? '📦 ' : '🏬 '}
                          {r.branchName}
                        </span>
                      </td>

                      <td style={{ padding: '12px 16px', color: '#374151' }}>
                        {r.creatorName}
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600 }}>
                        {r.totalItems} món
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        {r.diffItemsCount === 0 ? (
                          <span style={{ background: '#ecfdf5', color: '#047857', padding: '3px 9px', borderRadius: 6, fontSize: 11.5, fontWeight: 600, border: '1px solid #a7f3d0' }}>
                            ✓ Khớp hoàn toàn
                          </span>
                        ) : (
                          <span style={{ background: '#fef2f2', color: '#dc2626', padding: '3px 9px', borderRadius: 6, fontSize: 11.5, fontWeight: 600, border: '1px solid #fecaca' }}>
                            ⚠ Lệch {r.diffItemsCount} món
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: r.totalLossValue > 0 ? '#dc2626' : '#10b981', fontFamily: 'monospace' }}>
                        {r.totalLossValue > 0 ? `-${fmt(r.totalLossValue)}` : '0₫'}
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                        <span style={{
                          fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 6,
                          background: r.status === 'COMPLETED' ? '#f0fdf4' : '#f3f4f6',
                          color: r.status === 'COMPLETED' ? '#15803d' : '#6b7280',
                        }}>
                          {r.status === 'COMPLETED' ? 'Đã chốt' : 'Bản nháp'}
                        </span>
                      </td>

                      <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <button
                          onClick={() => setViewReceipt(r)}
                          style={{
                            border: '1px solid #d1d5db', background: '#fff', color: '#374151',
                            padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 500,
                            cursor: 'pointer', transition: 'all 0.15s'
                          }}
                        >
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* =========================================================
          GIAO DIỆN TẠO PHIẾU KIỂM ĐẾM MỚI (KHI BẤM NÚT)
      ========================================================= */}
      {viewMode === 'create' && (
        <>
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '16px 20px', marginBottom: 18, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Khu vực kiểm kê *</label>
              <select
                value={targetScope}
                onChange={e => {
                  setTargetScope(e.target.value as any)
                  setAuditList({})
                }}
                style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff' }}
              >
                <option value="store">🏬 Kho tại cửa hàng (Quầy pha chế & Kệ)</option>
                <option value="warehouse">📦 Kho Tổng Trung Tâm</option>
              </select>
            </div>

            {targetScope === 'store' && (
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Chọn cơ sở *</label>
                <select
                  value={selectedBranchId}
                  onChange={e => {
                    setSelectedBranchId(Number(e.target.value))
                    setAuditList({})
                  }}
                  style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff' }}
                >
                  {stores.filter(s => s.type === 'retail').map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Ngày ghi nhận</label>
              <input
                type="date"
                value={auditDate}
                onChange={e => setAuditDate(e.target.value)}
                style={{ width: '100%', padding: '6px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6 }}
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Ghi chú đợt kiểm kê</label>
              <input
                type="text"
                placeholder="VD: Kiểm kê cuối ca, kiểm hàng nhạy cảm..."
                value={auditNote}
                onChange={e => setAuditNote(e.target.value)}
                style={{ width: '100%', padding: '6px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6 }}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 16, alignItems: 'start' }}>
            {/* Cột trái: Catalog chọn món */}
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column', maxHeight: '74vh' }}>
              <div style={{ padding: '12px 14px', borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#111827' }}>Chọn mặt hàng kiểm đếm</span>
                  <button
                    onClick={handleSelectAllVisible}
                    style={{ background: 'none', border: 'none', color: '#00a884', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                  >
                    + Chọn tất cả ({filteredCatalog.length})
                  </button>
                </div>

                <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                  <select
                    value={filterCatalogType}
                    onChange={e => setFilterCatalogType(e.target.value)}
                    style={{ padding: '5px 6px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 4, background: '#fff', outline: 'none' }}
                  >
                    <option value="all">Tất cả</option>
                    <option value="INGREDIENT">Nguyên liệu</option>
                    <option value="PRODUCT">Sản phẩm</option>
                  </select>
                  <input
                    type="search"
                    placeholder="Tìm mã, tên món..."
                    value={searchCatalog}
                    onChange={e => setSearchCatalog(e.target.value)}
                    style={{ flex: 1, padding: '5px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                  />
                </div>
                <div style={{ fontSize: 11, color: '#9ca3af' }}>Bấm vào món để thêm vào phiếu kiểm kê</div>
              </div>

              <div style={{ overflowY: 'auto', flex: 1, padding: '8px' }}>
                {filteredCatalog.map(item => {
                  const isSelected = !!auditList[item.id]
                  const sysQty = getSystemQty(item)

                  return (
                    <div
                      key={item.id}
                      onClick={() => handleToggleSelectItem(item)}
                      style={{
                        padding: '9px 12px',
                        borderRadius: 8,
                        border: `1.5px solid ${isSelected ? '#00a884' : '#f3f4f6'}`,
                        background: isSelected ? '#f0fdf9' : '#fff',
                        marginBottom: 6,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <input type="checkbox" checked={isSelected} readOnly style={{ cursor: 'pointer', accentColor: '#00a884' }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: 13, fontWeight: 600, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {item.name}
                          </div>
                          <div style={{ fontSize: 11, color: '#6b7280' }}>
                            <span style={{ fontFamily: 'monospace', color: '#9ca3af', marginRight: 6 }}>{item.code}</span>
                            <span>{item.type === 'INGREDIENT' ? '☕ Nguyên liệu' : '🥐 Sản phẩm'}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0, marginLeft: 8 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: '#374151' }}>
                          {sysQty} <span style={{ fontSize: 10, color: '#9ca3af' }}>{item.unit}</span>
                        </div>
                        <div style={{ fontSize: 10, color: '#9ca3af' }}>Hệ thống</div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Cột phải: Bảng kiểm đếm */}
            <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{ padding: '12px 18px', borderBottom: '1px solid #e5e7eb', background: '#fafbfc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
                    Danh sách kiểm đếm ({auditArray.length} mặt hàng)
                  </span>
                  <div style={{ fontSize: 11.5, color: '#6b7280' }}>
                    Đang có <strong style={{ color: diffItems.length > 0 ? '#dc2626' : '#047857' }}>{diffItems.length}</strong> mặt hàng lệch sổ sách
                  </div>
                </div>

                {totalLossValue > 0 && (
                  <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: '4px 10px', borderRadius: 6, fontSize: 12, color: '#991b1b' }}>
                    Ước tính thiệt hại: <strong style={{ color: '#dc2626' }}>-{fmt(totalLossValue)}</strong>
                  </div>
                )}
              </div>

              {auditArray.length === 0 ? (
                <div style={{ padding: 48, textAlign: 'center', color: '#9ca3af' }}>
                  <span style={{ fontSize: 32, display: 'block', marginBottom: 8 }}>👈</span>
                  Chưa có mặt hàng nào được chọn.<br />
                  Vui lòng bấm chọn nguyên liệu hoặc sản phẩm ở cột bên trái để bắt đầu kiểm kê.
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 680 }}>
                    <thead>
                      <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
                        <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>MẶT HÀNG</th>
                        <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐVT</th>
                        <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>SỐ SÁCH</th>
                        <th style={{ padding: '10px 14px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#00a884', textTransform: 'uppercase', width: 110 }}>THỰC TẾ ĐẾM</th>
                        <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>LỆCH</th>
                        <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>LÝ DO GIẢI TRÌNH</th>
                        <th style={{ padding: '10px 14px', width: 40 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditArray.map(({ item, actualStock, reason }) => {
                        const sysQty = getSystemQty(item)
                        const diff = Math.round((actualStock - sysQty) * 100) / 100
                        const isDiff = Math.abs(diff) > 0.001
                        const diffValue = diff * item.cost

                        return (
                          <tr key={item.id} style={{ borderBottom: '1px solid #f3f4f6', background: isDiff ? '#fffbfb' : 'transparent' }}>
                            <td style={{ padding: '10px 14px' }}>
                              <div style={{ fontWeight: 600, color: '#111827' }}>{item.name}</div>
                              <div style={{ fontSize: 11, color: '#9ca3af' }}>{item.code} · {item.type === 'INGREDIENT' ? 'Nguyên liệu' : 'Sản phẩm'}</div>
                            </td>
                            <td style={{ padding: '10px 14px', color: '#6b7280' }}>{item.unit}</td>
                            <td style={{ padding: '10px 14px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: '#4b5563' }}>{sysQty}</td>
                            <td style={{ padding: '8px 14px', textAlign: 'center' }}>
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                value={actualStock}
                                onChange={e => handleChangeActual(item.id, Number(e.target.value))}
                                style={{
                                  width: 85, padding: '5px 8px', textAlign: 'center', fontSize: 13, fontWeight: 700,
                                  fontFamily: 'monospace', border: `1.5px solid ${isDiff ? '#f87171' : '#00a884'}`, borderRadius: 6, outline: 'none', background: '#fff'
                                }}
                              />
                            </td>
                            <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                              {!isDiff ? (
                                <span style={{ fontSize: 11.5, color: '#10b981', fontWeight: 600 }}>✓ Khớp</span>
                              ) : (
                                <div>
                                  <span style={{ fontSize: 12, fontWeight: 700, fontFamily: 'monospace', color: diff > 0 ? '#0284c7' : '#dc2626' }}>
                                    {diff > 0 ? `+${diff}` : diff} {item.unit}
                                  </span>
                                  <div style={{ fontSize: 10.5, color: diff > 0 ? '#0369a1' : '#b91c1c' }}>
                                    ({diff > 0 ? `+${fmt(diffValue)}` : fmt(diffValue)})
                                  </div>
                                </div>
                              )}
                            </td>
                            <td style={{ padding: '8px 14px' }}>
                              <input
                                type="text"
                                placeholder={isDiff ? 'Bắt buộc nhập lý do lệch...' : 'Ghi chú thêm...'}
                                value={reason}
                                onChange={e => handleChangeReason(item.id, e.target.value)}
                                style={{
                                  width: '100%', padding: '5px 8px', fontSize: 12,
                                  border: `1px solid ${isDiff && !reason.trim() ? '#fca5a5' : '#d1d5db'}`,
                                  background: isDiff && !reason.trim() ? '#fff5f5' : '#fff', borderRadius: 4, outline: 'none'
                                }}
                              />
                            </td>
                            <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                              <button
                                onClick={() => handleRemoveAuditItem(item.id)}
                                style={{ background: 'none', border: 'none', color: '#9ca3af', fontSize: 16, cursor: 'pointer', padding: '2px 4px' }}
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {auditArray.length > 0 && (
                <div style={{ padding: '12px 18px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fafbfc' }}>
                  <span style={{ fontSize: 12, color: '#6b7280' }}>
                    Phiếu gồm: <strong>{auditArray.filter(i => i.item.type === 'INGREDIENT').length}</strong> nguyên liệu, <strong>{auditArray.filter(i => i.item.type === 'PRODUCT').length}</strong> sản phẩm
                  </span>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => handleSaveAudit(false)}
                      style={{ border: '1px solid #d1d5db', background: '#fff', padding: '7px 14px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
                    >
                      Lưu nháp
                    </button>
                    <button
                      onClick={() => handleSaveAudit(true)}
                      style={{ border: 'none', background: '#00a884', color: '#fff', padding: '7px 16px', borderRadius: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Xác nhận kiểm kê
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        </>
      )}

      {/* Modal chi tiết phiếu kiểm kê */}
      {viewReceipt && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16
          }}
          onClick={() => setViewReceipt(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 12, width: '100%', maxWidth: 760, maxHeight: '90vh',
              display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '16px 22px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 17, fontWeight: 700, color: '#111827' }}>Chi tiết phiếu kiểm kê: {viewReceipt.code}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 6px', borderRadius: 4, background: '#ecfdf5', color: '#047857' }}>
                    {viewReceipt.status === 'COMPLETED' ? 'Đã chốt cập nhật' : 'Bản nháp'}
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  Địa điểm: <strong>{viewReceipt.branchName}</strong> · Lập bởi: <strong>{viewReceipt.creatorName}</strong> ({viewReceipt.date} lúc {viewReceipt.time})
                </div>
              </div>
              <button onClick={() => setViewReceipt(null)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 18 }}>
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>Tổng mặt hàng đếm</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#1e293b', marginTop: 2 }}>{viewReceipt.totalItems} món</div>
                </div>

                <div style={{ background: viewReceipt.diffItemsCount > 0 ? '#fff5f5' : '#f0fdf4', border: `1px solid ${viewReceipt.diffItemsCount > 0 ? '#fecaca' : '#bbf7d0'}`, borderRadius: 8, padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: viewReceipt.diffItemsCount > 0 ? '#991b1b' : '#047857', textTransform: 'uppercase', fontWeight: 600 }}>Số mặt hàng lệch</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: viewReceipt.diffItemsCount > 0 ? '#dc2626' : '#059669', marginTop: 2 }}>{viewReceipt.diffItemsCount} món</div>
                </div>

                <div style={{ background: '#fffaf5', border: '1px solid #fed7aa', borderRadius: 8, padding: '10px 14px' }}>
                  <div style={{ fontSize: 11, color: '#c2410c', textTransform: 'uppercase', fontWeight: 600 }}>Tổng giá trị hao hụt</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: '#ea580c', marginTop: 2 }}>-{fmt(viewReceipt.totalLossValue)}</div>
                </div>
              </div>

              {viewReceipt.note && (
                <div style={{ background: '#fafbfc', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 12.5, color: '#4b5563', marginBottom: 16 }}>
                  <strong>Ghi chú:</strong> {viewReceipt.note}
                </div>
              )}

              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
                    <th style={{ padding: '8px 10px', textAlign: 'left', color: '#6b7280' }}>MẶT HÀNG</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', color: '#6b7280' }}>SỐ SÁCH</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', color: '#6b7280' }}>THỰC ĐẾM</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', color: '#6b7280' }}>CHÊNH LỆCH</th>
                    <th style={{ padding: '8px 10px', textAlign: 'right', color: '#6b7280' }}>GIÁ TRỊ LỆCH</th>
                    <th style={{ padding: '8px 10px', textAlign: 'left', color: '#6b7280' }}>LÝ DO GIẢI TRÌNH</th>
                  </tr>
                </thead>
                <tbody>
                  {viewReceipt.items.map((item, idx) => {
                    const isDiff = Math.abs(item.diffQty) > 0.001
                    return (
                      <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6', background: isDiff ? '#fffbfb' : 'transparent' }}>
                        <td style={{ padding: '10px 10px' }}>
                          <div style={{ fontWeight: 600, color: '#111827' }}>{item.itemName}</div>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>{item.itemType === 'INGREDIENT' ? '☕ Nguyên liệu' : '🥐 Sản phẩm'}</div>
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', fontFamily: 'monospace' }}>{item.systemQty} {item.unit}</td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: '#00a884' }}>{item.actualQty} {item.unit}</td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: !isDiff ? '#10b981' : item.diffQty > 0 ? '#0284c7' : '#dc2626' }}>
                          {!isDiff ? '0' : (item.diffQty > 0 ? `+${item.diffQty}` : item.diffQty)} {item.unit}
                        </td>
                        <td style={{ padding: '10px 10px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 600, color: !isDiff ? '#6b7280' : item.diffValue > 0 ? '#0284c7' : '#dc2626' }}>
                          {!isDiff ? '0₫' : (item.diffValue > 0 ? `+${fmt(item.diffValue)}` : fmt(item.diffValue))}
                        </td>
                        <td style={{ padding: '10px 10px', color: item.reason ? '#374151' : '#9ca3af', fontStyle: item.reason ? 'normal' : 'italic' }}>
                          {item.reason || '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', background: '#fafbfc' }}>
              <button
                onClick={() => setViewReceipt(null)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 16px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}