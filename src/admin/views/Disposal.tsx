import { useState, useMemo } from 'react'
import { ingredients, stores } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export type ItemType = 'INGREDIENT' | 'PRODUCT'

export type StoreBatchItem = {
  id: string
  code: string
  name: string
  type: ItemType
  qty: number
  unit: string
  cost: number
  expiry: string
  storeId: number
}

// Danh mục hàng hóa có sẵn kết hợp theo từng cơ sở
const storeAvailableItems: StoreBatchItem[] = [
  ...ingredients.map(ing => ({
    id: `ING-${ing.id}`,
    code: `LOT-NL-00${ing.id}`,
    name: ing.name,
    type: 'INGREDIENT' as ItemType,
    qty: ing.shopStock,
    unit: ing.unit,
    cost: ing.cost,
    expiry: '2026-09-25',
    storeId: 2,
  })),
  { id: 'PRD-01', code: 'LOT-SP-001', name: 'Nước suối Aquafina 500ml', type: 'PRODUCT', qty: 48, unit: 'Chai', cost: 4200, expiry: '2027-03-01', storeId: 2 },
  { id: 'PRD-02', code: 'LOT-SP-002', name: 'Bánh Mousse Cacao', type: 'PRODUCT', qty: 12, unit: 'Cái', cost: 18000, expiry: '2026-09-11', storeId: 2 },
  { id: 'PRD-03', code: 'LOT-SP-003', name: 'Bánh Croissant Bơ Tỏi', type: 'PRODUCT', qty: 8, unit: 'Cái', cost: 15000, expiry: '2026-09-12', storeId: 3 },
  { id: 'PRD-04', code: 'LOT-SP-004', name: 'Trà Ô Long Tea+ Plus 450ml', type: 'PRODUCT', qty: 24, unit: 'Chai', cost: 7800, expiry: '2027-01-10', storeId: 3 },
  { id: 'PRD-05', code: 'LOT-SP-005', name: 'Hạt điều rang muối đóng lon', type: 'PRODUCT', qty: 15, unit: 'Lon', cost: 28000, expiry: '2027-02-15', storeId: 1 },
]

export type DisposalTicket = {
  id: string
  date: string
  time: string
  storeId: number
  storeName: string
  itemCode: string
  itemName: string
  itemType: ItemType
  batchCode: string
  qty: number
  unit: string
  costPerUnit: number
  totalLoss: number
  reason: 'expired' | 'broken' | 'damagedStorage' | 'returnWarehouse' | 'other'
  reasonLabel: string
  status: 'COMPLETED' | 'RETURNING'
  reportedBy: string
  storeManagerConfirm: string
  note: string
}

const reasonMap: Record<string, { label: string; color: string; bg: string }> = {
  expired:          { label: 'Hết hạn / Hư hỏng', color: '#dc2626', bg: '#fee2e2' },
  broken:           { label: 'Đổ vỡ khi pha chế / Phục vụ', color: '#d97706', bg: '#fef3c7' },
  damagedStorage:  { label: 'Hỏng do bảo quản tủ lạnh', color: '#b45309', bg: '#ffedd5' },
  returnWarehouse: { label: 'Hàng lỗi – Trả về Kho tổng', color: '#7c3aed', bg: '#ede9fe' },
  other:            { label: 'Lý do khác', color: '#4b5563', bg: '#f3f4f6' },
}

const initialTickets: DisposalTicket[] = [
  {
    id: 'DSP-260908-01',
    date: '2026-09-08',
    time: '14:20',
    storeId: 2,
    storeName: 'Cơ sở 1 – Q.1',
    itemCode: 'LOT-NL-002',
    itemName: 'Sữa đặc',
    itemType: 'INGREDIENT',
    batchCode: 'LOT-NL-002',
    qty: 2,
    unit: 'Hộp',
    costPerUnit: 20000,
    totalLoss: 40000,
    reason: 'expired',
    reasonLabel: 'Hết hạn / Hư hỏng',
    status: 'COMPLETED',
    reportedBy: 'Nguyễn Thị Lan (Barista)',
    storeManagerConfirm: 'Trần Thị Mai (Cửa hàng trưởng)',
    note: 'Sữa chua khi mở hộp đầu ca sáng',
  },
  {
    id: 'DSP-260907-02',
    date: '2026-09-07',
    time: '20:15',
    storeId: 3,
    storeName: 'Cơ sở 2 – P.Nhuận',
    itemCode: 'LOT-SP-002',
    itemName: 'Bánh Mousse Cacao',
    itemType: 'PRODUCT',
    batchCode: 'LOT-SP-002',
    qty: 1,
    unit: 'Cái',
    costPerUnit: 18000,
    totalLoss: 18000,
    reason: 'broken',
    reasonLabel: 'Đổ vỡ khi pha chế / Phục vụ',
    status: 'COMPLETED',
    reportedBy: 'Trần Văn Minh (Phục vụ)',
    storeManagerConfirm: 'Đặng Thảo Vy (Cửa hàng trưởng)',
    note: 'Làm rơi méo bánh khi bưng ra khay cho khách',
  },
  {
    id: 'DSP-260906-01',
    date: '2026-09-06',
    time: '11:00',
    storeId: 2,
    storeName: 'Cơ sở 1 – Q.1',
    itemCode: 'LOT-NL-003',
    itemName: 'Trân châu đen',
    itemType: 'INGREDIENT',
    batchCode: 'LOT-NL-003',
    qty: 1,
    unit: 'Kg',
    costPerUnit: 35000,
    totalLoss: 35000,
    reason: 'returnWarehouse',
    reasonLabel: 'Hàng lỗi – Trả về Kho tổng',
    status: 'RETURNING',
    reportedBy: 'Lê Thị Hoa (Kho quán)',
    storeManagerConfirm: 'Trần Thị Mai (Cửa hàng trưởng)',
    note: 'Bao bì rách từ lúc nhận xe điều chuyển, đã niêm phong gửi trả Kho tổng',
  },
  {
    id: 'DSP-260905-03',
    date: '2026-09-05',
    time: '16:45',
    storeId: 1,
    storeName: 'Kho Tổng Trung Tâm',
    itemCode: 'LOT-SP-005',
    itemName: 'Hạt điều rang muối đóng lon',
    itemType: 'PRODUCT',
    batchCode: 'LOT-SP-005',
    qty: 3,
    unit: 'Lon',
    costPerUnit: 28000,
    totalLoss: 84000,
    reason: 'damagedStorage',
    reasonLabel: 'Hỏng do bảo quản tủ lạnh',
    status: 'COMPLETED',
    reportedBy: 'Nguyễn Văn Chủ',
    storeManagerConfirm: 'Thủ kho xác nhận',
    note: 'Bị ẩm mốc do hơi nước ngưng tụ trong kho lạnh',
  }
]

interface Props {
  currentStoreId?: number
  currentStoreName?: string
  isHQMode?: boolean
}

export default function Disposal({ currentStoreId = 2, currentStoreName = 'Cơ sở 1 – Q.1', isHQMode = false }: Props) {
  const [tickets, setTickets] = useState<DisposalTicket[]>(initialTickets)

  // 1. Bộ lọc cơ sở thông minh (Mặc định chọn theo ngữ cảnh HQ hoặc Cửa hàng)
  const [selectedScope, setSelectedScope] = useState<string>(isHQMode ? 'all' : String(currentStoreId))

  // 2. Bộ lọc ngày thông minh & Phím chọn nhanh
  const [startDate, setStartDate] = useState<string>('2026-09-01')
  const [endDate, setEndDate] = useState<string>('2026-09-30')
  const [activeQuickDate, setActiveQuickDate] = useState<'today' | '7days' | 'month' | 'all' | 'custom'>('month')

  // 3. Bộ lọc phân loại & tìm kiếm
  const [filterType, setFilterType] = useState<string>('all')
  const [filterReason, setFilterReason] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState<string>('')

  // State Modal lập phiếu
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false)
  const [modalTargetStoreId, setModalTargetStoreId] = useState<number>(currentStoreId)
  const [modalItemType, setModalItemType] = useState<ItemType>('INGREDIENT')
  const [modalSearch, setModalSearch] = useState<string>('')
  const [selectedBatch, setSelectedBatch] = useState<StoreBatchItem | null>(null)
  const [inputQty, setInputQty] = useState<string>('1')
  const [inputReason, setInputReason] = useState<string>('expired')
  const [inputStaff, setInputStaff] = useState<string>('Nguyễn Thị Lan')
  const [inputNote, setInputNote] = useState<string>('')

  const [viewTicket, setViewTicket] = useState<DisposalTicket | null>(null)

  // Xử lý nút bấm nhanh ngày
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

  const handleStartDateChange = (val: string) => {
    setStartDate(val)
    setEndDate(val) // Đồng bộ ngay ngày kết thúc
    setActiveQuickDate('custom')
  }

  const handleEndDateChange = (val: string) => {
    setEndDate(val)
    setActiveQuickDate('custom')
  }

  // Lọc phiếu hủy theo Cơ sở + Ngày + Loại hàng + Lý do + Search
  const filteredTickets = useMemo(() => {
    return tickets.filter(t => {
      // Lọc cơ sở
      if (selectedScope !== 'all') {
        if (selectedScope === 'wh' && t.storeId !== 1) return false
        if (selectedScope !== 'wh' && String(t.storeId) !== selectedScope) return false
      }
      // Lọc ngày
      if (startDate && t.date < startDate) return false
      if (endDate && t.date > endDate) return false
      // Lọc loại hàng & nguyên nhân
      if (filterType !== 'all' && t.itemType !== filterType) return false
      if (filterReason !== 'all' && t.reason !== filterReason) return false
      if (searchTerm && !t.itemName.toLowerCase().includes(searchTerm.toLowerCase()) && !t.id.toLowerCase().includes(searchTerm.toLowerCase())) return false
      return true
    })
  }, [tickets, selectedScope, startDate, endDate, filterType, filterReason, searchTerm])

  const calculatedCost = selectedBatch ? Number(inputQty || 0) * selectedBatch.cost : 0
  const totalLossValue = filteredTickets.reduce((acc, t) => acc + t.totalLoss, 0)
  const totalItemsCount = filteredTickets.reduce((acc, t) => acc + t.qty, 0)
  const returningCount = filteredTickets.filter(t => t.status === 'RETURNING').length

  // Danh sách hàng có sẵn trong modal lọc theo loại và cơ sở tạo
  const modalAvailableBatches = useMemo(() => {
    return storeAvailableItems.filter(b => {
      if (b.type !== modalItemType) return false
      if (modalSearch && !b.name.toLowerCase().includes(modalSearch.toLowerCase()) && !b.code.toLowerCase().includes(modalSearch.toLowerCase())) {
        return false
      }
      return true
    })
  }, [modalItemType, modalSearch])

  const handleOpenCreateModal = () => {
    setShowCreateModal(true)
    setModalTargetStoreId(selectedScope !== 'all' && selectedScope !== 'wh' ? Number(selectedScope) : currentStoreId)
    setModalItemType('INGREDIENT')
    setModalSearch('')
    setSelectedBatch(null)
    setInputQty('1')
    setInputReason('expired')
    setInputNote('')
  }

  const handleCreateDisposal = () => {
    if (!selectedBatch || Number(inputQty) <= 0) {
      alert('Vui lòng chọn mặt hàng và nhập số lượng hủy hợp lệ!')
      return
    }

    if (Number(inputQty) > selectedBatch.qty) {
      alert(`Số lượng hủy vượt quá số tồn hiện tại của lô (${selectedBatch.qty} ${selectedBatch.unit})`)
      return
    }

    const storeObj = stores.find(s => s.id === modalTargetStoreId)
    const isReturning = inputReason === 'returnWarehouse'
    const newTicket: DisposalTicket = {
      id: `DSP-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(tickets.length + 1).padStart(2, '0')}`,
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toTimeString().slice(0, 5),
      storeId: modalTargetStoreId,
      storeName: storeObj ? storeObj.name : currentStoreName,
      itemCode: selectedBatch.code,
      itemName: selectedBatch.name,
      itemType: selectedBatch.type,
      batchCode: selectedBatch.code,
      qty: Number(inputQty),
      unit: selectedBatch.unit,
      costPerUnit: selectedBatch.cost,
      totalLoss: calculatedCost,
      reason: inputReason as any,
      reasonLabel: reasonMap[inputReason]?.label || 'Lý do khác',
      status: isReturning ? 'RETURNING' : 'COMPLETED',
      reportedBy: `${inputStaff} (Nhân viên quán)`,
      storeManagerConfirm: 'Quản lý cơ sở xác nhận',
      note: inputNote.trim() || 'Hủy trực tiếp tại quầy',
    }

    setTickets([newTicket, ...tickets])
    setShowCreateModal(false)
  }

  return (
    <div style={{ padding: '12px 20px', color: '#1f2937' }}>
      
      {/* 1. Header tinh gọn */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 20 }}>🗑️</span>
            <h1 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>
              Nhật Ký Hủy Kho & Hao Hụt
            </h1>
            <span style={{
              background: selectedScope === 'all' ? '#f3f4f6' : '#ecfdf5',
              color: selectedScope === 'all' ? '#374151' : '#047857',
              border: `1px solid ${selectedScope === 'all' ? '#d1d5db' : '#a7f3d0'}`,
              padding: '1px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600
            }}>
              {selectedScope === 'all' ? '🌐 Toàn chuỗi' : selectedScope === 'wh' ? '📦 Kho Tổng' : `🏬 ${stores.find(s=>s.id===Number(selectedScope))?.name || currentStoreName}`}
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>
            Module theo dõi tổn thất nguyên liệu, đổ vỡ sản phẩm và các phiếu trả hàng về Kho tổng
          </p>
        </div>

        <button
          onClick={handleOpenCreateModal}
          style={{
            background: '#dc2626', color: '#fff', border: 'none', borderRadius: 6,
            padding: '7px 14px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 5, boxShadow: '0 2px 5px rgba(220, 38, 38, 0.2)'
          }}
        >
          <span>+</span> Ghi nhận phiếu hủy mới
        </button>
      </div>

      {/* 2. THANH BỘ LỌC THÔNG MINH: PHẠM VI CƠ SỞ + KHOẢNG NGÀY */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 14px', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10, boxShadow: '0 1px 3px rgba(0,0,0,0.02)' }}>
        
        {/* Hàng 1: Chọn Cơ sở / Kho & Bộ lọc ngày */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', borderBottom: '1px solid #f3f4f6', paddingBottom: 10 }}>
          
          {/* Lọc phạm vi cơ sở */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Phạm vi:</span>
            <select
              value={selectedScope}
              onChange={e => setSelectedScope(e.target.value)}
              style={{ padding: '5px 8px', fontSize: 12, border: '1.5px solid #00a884', borderRadius: 6, background: '#fff', fontWeight: 600, color: '#065f46', outline: 'none' }}
            >
              <option value="all">🌐 Toàn bộ cơ sở (Toàn chuỗi)</option>
              <option value="wh">📦 Kho Tổng Trung Tâm</option>
              {stores.filter(s => s.type === 'retail').map(s => (
                <option key={s.id} value={s.id}>🏬 {s.name}</option>
              ))}
            </select>
          </div>

          <div style={{ width: 1, height: 20, background: '#e5e7eb' }} />

          {/* Lọc theo ngày thông minh */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>📅 Thời gian:</span>
            <input
              type="date"
              value={startDate}
              onChange={e => handleStartDateChange(e.target.value)}
              title="Chọn ngày bắt đầu (tự động đồng bộ ngày kết thúc)"
              style={{ padding: '4px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff', outline: 'none' }}
            />
            <span style={{ fontSize: 11, color: '#9ca3af' }}>đến</span>
            <input
              type="date"
              value={endDate}
              onChange={e => handleEndDateChange(e.target.value)}
              style={{ padding: '4px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff', outline: 'none' }}
            />
          </div>

          {/* Các nút bấm ngày nhanh đổi màu */}
          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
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
                    padding: '3px 8px', fontSize: 11.5,
                    fontWeight: isActive ? 600 : 500,
                    borderRadius: 4,
                    border: `1px solid ${isActive ? '#00a884' : '#e2e8f0'}`,
                    background: isActive ? '#00a884' : '#f8fafc',
                    color: isActive ? '#fff' : '#475569',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {btn.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Hàng 2: Tìm kiếm, Loại hàng & Nguyên nhân */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="search"
            placeholder="Tìm mã phiếu, tên món..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            style={{ width: 210, padding: '5px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, outline: 'none' }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Phân loại:</label>
            <select
              value={filterType}
              onChange={e => setFilterType(e.target.value)}
              style={{ padding: '5px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả mặt hàng</option>
              <option value="INGREDIENT">☕ Nguyên vật liệu pha chế</option>
              <option value="PRODUCT">🥐 Sản phẩm bán sẵn / Bánh</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <label style={{ fontSize: 12, color: '#6b7280', fontWeight: 500 }}>Nguyên nhân:</label>
            <select
              value={filterReason}
              onChange={e => setFilterReason(e.target.value)}
              style={{ padding: '5px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả nguyên nhân</option>
              <option value="expired">Hết hạn / Hư hỏng</option>
              <option value="broken">Đổ vỡ khi pha chế / Phục vụ</option>
              <option value="damagedStorage">Hỏng do bảo quản tủ lạnh</option>
              <option value="returnWarehouse">Hàng lỗi – Trả về Kho tổng</option>
            </select>
          </div>

          <div style={{ marginLeft: 'auto', fontSize: 11.5, color: '#9ca3af' }}>
            Hiển thị <strong>{filteredTickets.length}</strong> phiếu
          </div>
        </div>

      </div>

      {/* 3. Chỉ số tóm tắt gọn gàng */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 12 }}>
        <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 6, padding: '9px 14px' }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#991b1b', textTransform: 'uppercase' }}>Tổng thiệt hại kỳ lọc</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#dc2626', margin: '2px 0 1px' }}>{fmt(totalLossValue)}</div>
          <div style={{ fontSize: 11, color: '#b91c1c' }}>Giá vốn các lô hàng bị hủy</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '9px 14px' }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Số lượng phiếu ghi nhận</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#111827', margin: '2px 0 1px' }}>{filteredTickets.length} phiếu ({totalItemsCount} đơn vị)</div>
          <div style={{ fontSize: 11, color: '#059669' }}>Đã hoàn tất trừ sổ kho</div>
        </div>

        <div style={{ background: '#fdf4ff', border: '1px solid #f0abfc', borderRadius: 6, padding: '9px 14px' }}>
          <div style={{ fontSize: 10.5, fontWeight: 600, color: '#86198f', textTransform: 'uppercase' }}>Hàng lỗi chờ trả Kho tổng</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#a21caf', margin: '2px 0 1px' }}>{returningCount} phiếu</div>
          <div style={{ fontSize: 11, color: '#701a75' }}>Chờ xe nhận hoàn về</div>
        </div>
      </div>

      {/* 4. Bảng danh sách phiếu hủy */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 920 }}>
          <thead>
            <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>MÃ PHIẾU / THỜI GIAN</th>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐỊA ĐIỂM / CƠ SỞ</th>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>MẶT HÀNG & LÔ TỒN</th>
              <th style={{ padding: '10px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>LÝ DO GHI NHẬN</th>
              <th style={{ padding: '10px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>THIỆT HẠI</th>
              <th style={{ padding: '10px 14px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TRẠNG THÁI</th>
              <th style={{ padding: '10px 14px', textAlign: 'right', width: 85 }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredTickets.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: 28, textAlign: 'center', color: '#9ca3af' }}>
                  Không có phiếu hủy kho nào theo điều kiện thời gian và cơ sở đã chọn.
                </td>
              </tr>
            ) : (
              filteredTickets.map(t => {
                const reasonStyle = reasonMap[t.reason] || reasonMap.other
                return (
                  <tr key={t.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '9px 14px' }}>
                      <div style={{ fontFamily: 'monospace', fontWeight: 700, color: '#111827' }}>{t.id}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>{t.date} · {t.time}</div>
                    </td>

                    <td style={{ padding: '9px 14px' }}>
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4,
                        background: t.storeId === 1 ? '#eff6ff' : '#fef3c7',
                        color: t.storeId === 1 ? '#1d4ed8' : '#92400e'
                      }}>
                        {t.storeId === 1 ? '📦 ' : '🏬 '}
                        {t.storeName}
                      </span>
                    </td>

                    <td style={{ padding: '9px 14px' }}>
                      <div style={{ fontWeight: 600, color: '#111827' }}>{t.itemName}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        <span style={{ color: t.itemType === 'INGREDIENT' ? '#047857' : '#1d4ed8', fontWeight: 600 }}>
                          {t.itemType === 'INGREDIENT' ? '☕ Nguyên liệu' : '🥐 Sản phẩm'}
                        </span>
                        {' · '}Lô: <span style={{ fontFamily: 'monospace' }}>{t.batchCode}</span> ({t.qty} {t.unit})
                      </div>
                    </td>

                    <td style={{ padding: '9px 14px' }}>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4, background: reasonStyle.bg, color: reasonStyle.color }}>
                        {t.reasonLabel}
                      </span>
                    </td>

                    <td style={{ padding: '9px 14px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: '#dc2626' }}>
                      {fmt(t.totalLoss)}
                    </td>

                    <td style={{ padding: '9px 14px', textAlign: 'center' }}>
                      {t.status === 'COMPLETED' ? (
                        <span style={{ background: '#ecfdf5', color: '#047857', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                          ✓ Đã trừ kho
                        </span>
                      ) : (
                        <span style={{ background: '#fdf4ff', color: '#9333ea', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600, border: '1px solid #f0abfc' }}>
                          📦 Chờ trả Kho tổng
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '9px 14px', textAlign: 'right' }}>
                      <button
                        onClick={() => setViewTicket(t)}
                        style={{ border: '1px solid #d1d5db', background: '#fff', color: '#374151', padding: '3px 8px', borderRadius: 4, fontSize: 11.5, cursor: 'pointer' }}
                      >
                        Chi tiết
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* =========================================================
          MODAL: TẠO PHIẾU HỦY KHO (CÓ CHỌN CƠ SỞ KHI Ở CHUỖI)
      ========================================================= */}
      {showCreateModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setShowCreateModal(false)}
        >
          <div
            style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 560, maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Ghi Nhận Hủy Kho</h3>
                <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 1 }}>Trừ trực tiếp số lượng khỏi tồn kho thực tế</div>
              </div>
              <button onClick={() => setShowCreateModal(false)} style={{ background: 'none', border: 'none', fontSize: 18, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '16px 18px', overflowY: 'auto', display: 'grid', gap: 14 }}>
              
              {/* Chọn Cơ sở ghi nhận (nếu đang ở chế độ Chuỗi) */}
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Địa điểm / Cơ sở áp dụng *</label>
                <select
                  value={modalTargetStoreId}
                  onChange={e => setModalTargetStoreId(Number(e.target.value))}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff' }}
                >
                  <option value={1}>📦 Kho Tổng Trung Tâm</option>
                  {stores.filter(s => s.type === 'retail').map(s => (
                    <option key={s.id} value={s.id}>🏬 {s.name}</option>
                  ))}
                </select>
              </div>

              {/* Bước 1: Chọn Phân loại hàng */}
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 5 }}>Phân loại mặt hàng cần hủy *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setModalItemType('INGREDIENT')
                      setSelectedBatch(null)
                    }}
                    style={{
                      padding: '7px 10px', fontSize: 12, fontWeight: 600, borderRadius: 6,
                      border: `1.5px solid ${modalItemType === 'INGREDIENT' ? '#00a884' : '#d1d5db'}`,
                      background: modalItemType === 'INGREDIENT' ? '#f0fdf9' : '#fff',
                      color: modalItemType === 'INGREDIENT' ? '#047857' : '#4b5563',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5
                    }}
                  >
                    <span>☕</span> Nguyên liệu ({ingredients.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setModalItemType('PRODUCT')
                      setSelectedBatch(null)
                    }}
                    style={{
                      padding: '7px 10px', fontSize: 12, fontWeight: 600, borderRadius: 6,
                      border: `1.5px solid ${modalItemType === 'PRODUCT' ? '#00a884' : '#d1d5db'}`,
                      background: modalItemType === 'PRODUCT' ? '#f0fdf9' : '#fff',
                      color: modalItemType === 'PRODUCT' ? '#047857' : '#4b5563',
                      cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5
                    }}
                  >
                    <span>🥐</span> Sản phẩm / Bánh (5)
                  </button>
                </div>
              </div>

              {/* Bước 2: Tìm kiếm & Chọn mặt hàng */}
              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Tìm và chọn mặt hàng trong kho/quầy *</label>
                <div style={{ position: 'relative', marginBottom: 6 }}>
                  <input
                    type="search"
                    placeholder={`Tìm ${modalItemType === 'INGREDIENT' ? 'nguyên liệu' : 'sản phẩm'} (tên hoặc mã lô)...`}
                    value={modalSearch}
                    onChange={e => setModalSearch(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px 6px 28px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, outline: 'none' }}
                  />
                  <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af', fontSize: 12 }}>🔍</span>
                </div>

                <div style={{ border: '1px solid #e5e7eb', borderRadius: 5, maxHeight: 130, overflowY: 'auto', background: '#fafbfc' }}>
                  {modalAvailableBatches.length === 0 ? (
                    <div style={{ padding: 14, textAlign: 'center', color: '#9ca3af', fontSize: 11.5 }}>
                      Không tìm thấy mặt hàng nào phù hợp
                    </div>
                  ) : (
                    modalAvailableBatches.map(b => {
                      const isSelected = selectedBatch?.id === b.id
                      return (
                        <div
                          key={b.id}
                          onClick={() => setSelectedBatch(b)}
                          style={{
                            padding: '6px 10px', borderBottom: '1px solid #f3f4f6',
                            background: isSelected ? '#ecfdf5' : '#fff', cursor: 'pointer',
                            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                          }}
                        >
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, color: isSelected ? '#047857' : '#111827' }}>{b.name}</div>
                            <div style={{ fontSize: 10.5, color: '#6b7280' }}>Mã: {b.code} · HSD: {b.expiry}</div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#111827' }}>Tồn: {b.qty} {b.unit}</div>
                            <div style={{ fontSize: 10, color: '#9ca3af' }}>{fmt(b.cost)}/{b.unit}</div>
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

              {selectedBatch && (
                <div style={{ background: '#f0fdf9', border: '1px solid #a7f3d0', padding: '8px 12px', borderRadius: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#047857', fontWeight: 600 }}>ĐÃ CHỌN:</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#065f46' }}>{selectedBatch.name}</div>
                    <div style={{ fontSize: 10.5, color: '#047857' }}>Tồn: {selectedBatch.qty} {selectedBatch.unit} (Vốn: {fmt(selectedBatch.cost)})</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBatch(null)}
                    style={{ background: 'none', border: 'none', color: '#059669', fontSize: 11.5, cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    Đổi món
                  </button>
                </div>
              )}

              {/* Bước 3: Số lượng & Lý do */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 8 }}>
                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>Số lượng hủy *</label>
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={inputQty}
                    onChange={e => setInputQty(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5 }}
                  />
                  {selectedBatch && (
                    <div style={{ fontSize: 10.5, color: '#6b7280', marginTop: 2 }}>Đơn vị tính: <strong>{selectedBatch.unit}</strong></div>
                  )}
                </div>

                <div>
                  <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>Nguyên nhân hủy *</label>
                  <select
                    value={inputReason}
                    onChange={e => setInputReason(e.target.value)}
                    style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff' }}
                  >
                    <option value="expired">Hết hạn / Hư hỏng</option>
                    <option value="broken">Đổ vỡ khi pha chế / Phục vụ</option>
                    <option value="damagedStorage">Hỏng do bảo quản tủ lạnh</option>
                    <option value="returnWarehouse">Hàng lỗi – Trả về Kho tổng</option>
                    <option value="other">Lý do khác</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>Nhân viên thực hiện *</label>
                <input
                  type="text"
                  value={inputStaff}
                  onChange={e => setInputStaff(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 11.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 3 }}>Ghi chú chi tiết</label>
                <input
                  type="text"
                  placeholder="Mô tả sự việc..."
                  value={inputNote}
                  onChange={e => setInputNote(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 5 }}
                />
              </div>

              {calculatedCost > 0 && (
                <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', padding: '8px 12px', borderRadius: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 11.5, color: '#991b1b', fontWeight: 600 }}>Thiệt hại tính vào quán:</span>
                  <span style={{ fontSize: 15, fontWeight: 800, color: '#dc2626', fontFamily: 'monospace' }}>{fmt(calculatedCost)}</span>
                </div>
              )}
            </div>

            <div style={{ padding: '10px 18px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 6, background: '#fafbfc' }}>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '5px 12px', borderRadius: 5, fontSize: 12, cursor: 'pointer' }}
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleCreateDisposal}
                disabled={!selectedBatch}
                style={{
                  border: 'none',
                  background: selectedBatch ? '#dc2626' : '#9ca3af',
                  color: '#fff',
                  padding: '5px 14px',
                  borderRadius: 5,
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: selectedBatch ? 'pointer' : 'not-allowed'
                }}
              >
                Xác nhận & Trừ tồn kho
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Xem chi tiết */}
      {viewTicket && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setViewTicket(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#111827' }}>Hồ sơ phiếu: {viewTicket.id}</h3>
                <div style={{ fontSize: 11, color: '#6b7280', marginTop: 1 }}>{viewTicket.date} lúc {viewTicket.time}</div>
              </div>
              <button onClick={() => setViewTicket(null)} style={{ background: 'none', border: 'none', fontSize: 18, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '16px 18px', display: 'grid', gap: 10 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: '#f8fafc', padding: 10, borderRadius: 6, border: '1px solid #e2e8f0' }}>
                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Mặt hàng & Cơ sở</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginTop: 1 }}>{viewTicket.itemName}</div>
                  <div style={{ fontSize: 11, color: '#047857' }}>{viewTicket.storeName}</div>
                </div>

                <div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Số lượng hủy</div>
                  <div style={{ fontSize: 14, fontWeight: 800, color: '#dc2626', marginTop: 1, fontFamily: 'monospace' }}>
                    {viewTicket.qty} {viewTicket.unit}
                  </div>
                  <div style={{ fontSize: 10.5, color: '#64748b' }}>Đơn giá: {fmt(viewTicket.costPerUnit)}</div>
                </div>
              </div>

              <div>
                <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600 }}>LÝ DO GHI NHẬN:</div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#111827', marginTop: 1 }}>{viewTicket.reasonLabel}</div>
                {viewTicket.note && (
                  <div style={{ fontSize: 11.5, color: '#4b5563', marginTop: 3, background: '#f9fafb', padding: '5px 8px', borderRadius: 4, border: '1px solid #f3f4f6' }}>
                    <em>"{viewTicket.note}"</em>
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 11.5 }}>
                <div>
                  <span style={{ color: '#64748b' }}>Người ghi nhận:</span>
                  <div style={{ fontWeight: 600, color: '#111827' }}>{viewTicket.reportedBy}</div>
                </div>
                <div>
                  <span style={{ color: '#64748b' }}>Xác nhận tại cơ sở:</span>
                  <div style={{ fontWeight: 600, color: '#111827' }}>{viewTicket.storeManagerConfirm}</div>
                </div>
              </div>

              <div style={{ padding: '8px 12px', background: '#fef2f2', borderRadius: 5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 600, color: '#991b1b' }}>Giá trị thiệt hại:</span>
                <span style={{ fontSize: 16, fontWeight: 800, color: '#dc2626', fontFamily: 'monospace' }}>{fmt(viewTicket.totalLoss)}</span>
              </div>
            </div>

            <div style={{ padding: '10px 18px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', background: '#fafbfc' }}>
              <button
                onClick={() => setViewTicket(null)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '5px 14px', borderRadius: 5, fontSize: 12, cursor: 'pointer' }}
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