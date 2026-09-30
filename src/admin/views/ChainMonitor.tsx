import { useState } from 'react'
import { shifts, stores, shopInventory, ingredients } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

type Tab = 'shifts' | 'cash' | 'waste' | 'fraud' | 'stock' | 'auditlog'

// Dữ liệu mẫu hóa đơn bị hủy phục vụ pop-up drilldown từ card cơ sở
const cancelledInvoices = [
  { id: 234, code: 'INV0000234', branchCode: 'CN-01', branchName: 'Cơ sở 1 – Q.1', employeeName: 'Trần Văn Minh', cancelReason: 'Khách đổi ý sau khi quét QR', totalAmount: 85000, vatAmount: 6296, cancelledAt: '13:47:22 11/08/2026', items: 'Trà đào cam sả (L), Topping trân châu trắng' },
  { id: 235, code: 'INV0000235', branchCode: 'CN-02', branchName: 'Cơ sở 2 – P.Nhuận', employeeName: 'Lê Thị Hoa', cancelReason: 'Thu ngân bấm trùng bill', totalAmount: 45000, vatAmount: 3333, cancelledAt: '11:15:02 11/08/2026', items: 'Cà phê sữa đá (M)' },
  { id: 236, code: 'INV0000236', branchCode: 'CN-03', branchName: 'Cơ sở 3 – B.Thạnh', employeeName: 'Nguyễn Văn Nam', cancelReason: 'Hết nguyên liệu pha chế', totalAmount: 50000, vatAmount: 3704, cancelledAt: '09:20:18 11/08/2026', items: 'Sinh tố bơ (Standard)' },
]

const wasteData = [
  { id: 'WL-001', branch: 'CN-01', code: '#SH-001', employee: 'Nguyễn Thị Lan', item: 'Trà đào', qty: 0.3, unit: 'kg', reason: 'Đổ vỡ pha chế', loss: 25500, status: 'pending' as const, time: '14:22' },
  { id: 'WL-002', branch: 'CN-02', code: '#SH-003', employee: 'Lê Thị Hoa', item: 'Sữa đặc', qty: 2, unit: 'lon', reason: 'Hết hạn sử dụng', loss: 44000, status: 'approved' as const, time: '15:40' },
  { id: 'WL-003', branch: 'CN-01', code: '#SH-002', employee: 'Trần Văn Minh', item: 'Cam tươi', qty: 0.5, unit: 'kg', reason: 'Hàng lỗi NCC', loss: 12500, status: 'pending' as const, time: '16:05' },
]

const fraudAlerts = [
  { id: 'FA-001', type: 'billCancel', branch: 'CN-01', employee: 'Trần Văn Minh', desc: 'Hủy đơn #INV-0234 sau khi quét QR thanh toán 85.000₫', time: '13:47:22', level: 'high' as const, handled: false, snapshot: true },
  { id: 'FA-002', type: 'aiFace', branch: 'CN-02', employee: 'Lê Thị Hoa', desc: 'Điểm danh AI confidence 64% — ngưỡng cảnh báo < 70%', time: '07:01:15', level: 'medium' as const, handled: false, snapshot: true },
  { id: 'FA-003', type: 'pinFail', branch: 'CN-01', employee: 'Unknown', desc: 'Nhập sai PIN mở két 3 lần liên tiếp — tự khóa 15 phút', time: '11:23:50', level: 'high' as const, handled: true, snapshot: false },
  { id: 'FA-004', type: 'cashOpen', branch: 'CN-01', employee: 'Nguyễn Thị Lan', desc: 'Mở két tiền không có bill tiền mặt nào trong vòng 5 phút', time: '09:12:33', level: 'medium' as const, handled: true, snapshot: false },
]

const auditLog = [
  { id: 1, time: '16:23:41', date: '11/08', branch: 'CN-01', employee: 'Trần Văn Minh', device: 'POS-01', action: 'Hủy đơn', actionType: 'cancel', detail: '#INV-0234 — Khách đổi ý | 85.000₫', level: 'danger' as const, aiConf: null as number | null, hasPhoto: true },
  { id: 2, time: '15:40:02', date: '11/08', branch: 'CN-02', employee: 'Lê Thị Hoa', device: 'POS-03', action: 'Đóng ca', actionType: 'shift', detail: '#SH-003 — Két khớp +20.000₫', level: 'info' as const, aiConf: null, hasPhoto: false },
  { id: 3, time: '14:22:17', date: '11/08', branch: 'CN-01', employee: 'Nguyễn Thị Lan', device: 'POS-01', action: 'Báo hao hụt', actionType: 'waste', detail: 'Cam tươi 0.5kg rơi vỡ | 12.500₫', level: 'warn' as const, aiConf: null, hasPhoto: true },
  { id: 4, time: '13:47:22', date: '11/08', branch: 'CN-01', employee: 'Trần Văn Minh', device: 'POS-01', action: 'Hủy đơn sau QR', actionType: 'cancel', detail: '#INV-0234 — Phát hiện bất thường', level: 'danger' as const, aiConf: null, hasPhoto: false },
  { id: 5, time: '11:23:50', date: '11/08', branch: 'CN-01', employee: 'Unknown', device: 'POS-01', action: 'Nhập sai PIN ×3', actionType: 'pin', detail: 'Tự khóa két 15 phút', level: 'danger' as const, aiConf: null, hasPhoto: false },
  { id: 6, time: '09:12:33', date: '11/08', branch: 'CN-01', employee: 'Nguyễn Thị Lan', device: 'POS-01', action: 'Mở két bất thường', actionType: 'cash', detail: 'Không có bill TM trong 5 phút', level: 'warn' as const, aiConf: null, hasPhoto: false },
  { id: 7, time: '08:45:10', date: '11/08', branch: 'CN-02', employee: 'Lê Thị Hoa', device: 'POS-03', action: 'Điểm danh AI', actionType: 'checkin', detail: 'Mở ca #SH-003', level: 'warn' as const, aiConf: 64.2, hasPhoto: true },
  { id: 8, time: '07:15:02', date: '11/08', branch: 'CN-01', employee: 'Nguyễn Thị Lan', device: 'POS-01', action: 'Mở ca', actionType: 'shift', detail: '#SH-001', level: 'info' as const, aiConf: 98.5, hasPhoto: true },
  { id: 9, time: '07:00:11', date: '11/08', branch: 'CN-02', employee: 'Lê Thị Hoa', device: 'POS-03', action: 'Điểm danh AI', actionType: 'checkin', detail: 'Liveness passed', level: 'info' as const, aiConf: 94.2, hasPhoto: true },
]

type ShiftDetail = {
  id?: number
  code: string
  employee: string
  date: string
  start: string
  end: string
  status: 'open' | 'closed' | 'forceClosed'
  openingBalance: number
  cash: number
  transfer: number
  theoreticalCash: number
  actualCash: number | null
  discrepancy: number | null
  explanation: string | null
  orders: number
  storeName: string
}

const dateRanges = ['Hôm nay', 'Hôm qua', '7 ngày qua', '30 ngày qua', 'Tùy chọn']
const lowStockItems = [
  { name: 'Trân châu đen', current: 0.3, unit: 'kg', min: 1, suggest: 3 },
  { name: 'Sữa đặc', current: 2, unit: 'lon', min: 5, suggest: 10 },
  { name: 'Cam tươi', current: 1.2, unit: 'kg', min: 3, suggest: 5 },
]

export default function ChainMonitor() {
  const [tab, setTab] = useState<Tab>('shifts')
  const [storeFilter, setStoreFilter] = useState('all')
  const [logSearch, setLogSearch] = useState('')
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | 'danger' | 'warn' | 'info'>('all')
  const [logBranchFilter, setLogBranchFilter] = useState('all')
  const [logActionFilter, setLogActionFilter] = useState('all')
  const [shiftDetail, setShiftDetail] = useState<ShiftDetail | null>(null)
  const [isClosingInDetail, setIsClosingInDetail] = useState(false)
  const [closingActualCashInput, setClosingActualCashInput] = useState<string>('')
  const [closingNoteInput, setClosingNoteInput] = useState('')
  // State xử lý lệch két theo chuẩn Schema differenceStatus
  const [cashActionModal, setCashActionModal] = useState<typeof shifts[0] | null>(null)
  const [differenceStatusChoice, setDifferenceStatusChoice] = useState<'deductSalary' | 'storeExpense' | 'refundCustomer'>('deductSalary')
  const [cashResolutionNote, setCashResolutionNote] = useState('')

  // State pop-up xem nhanh hóa đơn hủy
  const [viewingCancelStoreCode, setViewingCancelStoreCode] = useState<string | null>(null)

  const [fraudDetail, setFraudDetail] = useState<typeof fraudAlerts[0] | null>(null)
  const [wasteApproveId, setWasteApproveId] = useState<string | null>(null)
  const [dateRangeOpen, setDateRangeOpen] = useState(false)
  const [dateRange, setDateRange] = useState('7 ngày qua')
  const [customFrom, setCustomFrom] = useState('2026-08-05')
  const [customTo, setCustomTo] = useState('2026-08-11')
  const [showTransferModal, setShowTransferModal] = useState(false)
  const [transferStore, setTransferStore] = useState<string>('')
  const [logDrawer, setLogDrawer] = useState<typeof auditLog[0] | null>(null)

  const openShifts = shifts.filter(s => s.status === 'open')
  const allShifts = [...shifts].sort((a, b) => b.date.localeCompare(a.date) || b.start.localeCompare(a.start))
  const discrepancyShifts = shifts.filter(s => s.discrepancy !== null && s.discrepancy !== 0 && s.status === 'closed')
  const totalCashInRegisters = openShifts.reduce((sum, s) => sum + s.theoreticalCash, 0)
  const retailStores = stores.filter(s => s.type === 'retail')
  const totalWasteLoss = wasteData.reduce((s, w) => s + w.loss, 0)

  const storeLowStock = retailStores.map(store => {
    const storeStock = shopInventory.filter(si => si.storeId === store.id)
    const lowItems = ingredients.filter(ing => {
      const si = storeStock.find(s => s.ingredientId === ing.id)
      return si && si.stock <= ing.minLevel
    })
    return { store, lowItems }
  }).filter(s => s.lowItems.length > 0)

  const filteredShifts = storeFilter === 'all' ? allShifts : allShifts.filter(s => {
    const store = stores.find(st => st.id === s.storeId)
    return store?.code === storeFilter
  })
  const filteredDisc = storeFilter === 'all' ? discrepancyShifts : discrepancyShifts.filter(s => {
    const store = stores.find(st => st.id === s.storeId)
    return store?.code === storeFilter
  })
  const filteredWaste = storeFilter === 'all' ? wasteData : wasteData.filter(w => {
    const store = retailStores.find(st => st.code === storeFilter)
    return store && w.branch === storeFilter
  })
  const filteredFraud = storeFilter === 'all' ? fraudAlerts : fraudAlerts.filter(f => f.branch === storeFilter)
  const filteredStock = storeFilter === 'all' ? storeLowStock : storeLowStock.filter(s => s.store.code === storeFilter)

  const filteredLog = auditLog.filter(l => {
    if (logSearch && !l.employee.toLowerCase().includes(logSearch.toLowerCase()) && !l.action.toLowerCase().includes(logSearch.toLowerCase()) && !l.branch.toLowerCase().includes(logSearch.toLowerCase()) && !l.detail.toLowerCase().includes(logSearch.toLowerCase())) return false
    if (logLevelFilter !== 'all' && l.level !== logLevelFilter) return false
    if (logBranchFilter !== 'all' && l.branch !== logBranchFilter) return false
    if (logActionFilter !== 'all' && l.actionType !== logActionFilter) return false
    return true
  })

  const dateLabel = dateRange === 'Tùy chọn'
    ? `${customFrom.split('-').reverse().join('/')} – ${customTo.split('-').reverse().join('/')}`
    : dateRange === 'Hôm nay' ? 'Hôm nay, 11/08/2026'
      : dateRange === 'Hôm qua' ? '10/08/2026'
        : dateRange === '7 ngày qua' ? '05/08 – 11/08/2026'
          : '12/07 – 11/08/2026'

  const tabs: { id: Tab; label: string; badge?: number }[] = [
    { id: 'shifts', label: '🕐 Ca làm', badge: openShifts.length },
    { id: 'cash', label: '💰 Két tiền', badge: discrepancyShifts.length },
    { id: 'waste', label: '🗑️ Hao hụt', badge: wasteData.filter(w => w.status === 'pending').length },
    { id: 'fraud', label: '🚨 Cảnh báo', badge: fraudAlerts.filter(f => !f.handled).length },
    { id: 'stock', label: '📦 Tồn kho', badge: storeLowStock.reduce((s, x) => s + x.lowItems.length, 0) },
    { id: 'auditlog', label: '📋 Log hệ thống' },
  ]

  const TabToolbar = ({ tab }: { tab: Tab }) => (
    <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap', alignItems: 'center' }}>
      <input
        type="search"
        placeholder="Tìm kiếm nhanh..."
        style={{ flex: 1, minWidth: 180, maxWidth: 280, fontSize: 12.5, padding: '6px 10px' }}
      />
      <select
        value={storeFilter}
        onChange={e => setStoreFilter(e.target.value)}
        style={{ fontSize: 12.5 }}
      >
        <option value="all">Tất cả cơ sở</option>
        {retailStores.map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
      </select>
    </div>
  )

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1300, color: '#1f2937' }}>

      {/* Header */}
      <div className="section-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <span style={{ fontSize: 22 }}>📡</span>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0, color: '#111827' }}>Giám sát vận hành realtime</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#10b981', fontWeight: 600, background: '#f0fdf4', border: '1px solid #a7f3d0', padding: '3px 10px', borderRadius: 9999 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s ease-in-out infinite' }} />
              Đang kết nối realtime (cập nhật 60s)
            </div>
          </div>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>Toàn chuỗi</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {/* Date range picker */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setDateRangeOpen(o => !o)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', fontSize: 12.5, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 7, cursor: 'pointer', fontFamily: 'inherit', color: '#374151' }}
            >
              <span style={{ fontSize: 13 }}>📅</span>
              <span style={{ fontFamily: 'monospace' }}>{dateLabel}</span>
              <span style={{ fontSize: 9, color: '#9ca3af' }}>▼</span>
            </button>
            {dateRangeOpen && (
              <>
                <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setDateRangeOpen(false)} />
                <div style={{ position: 'absolute', top: 'calc(100% + 4px)', right: 0, zIndex: 50, background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 10, boxShadow: '0 8px 28px rgba(0,0,0,0.13)', minWidth: 240, overflow: 'hidden' }}>
                  {dateRanges.map(r => (
                    <button
                      key={r}
                      onClick={() => { setDateRange(r); if (r !== 'Tùy chọn') setDateRangeOpen(false) }}
                      style={{ width: '100%', padding: '9px 16px', textAlign: 'left', fontSize: 13, fontFamily: 'inherit', background: dateRange === r ? '#f0fdf4' : 'transparent', color: dateRange === r ? '#065f46' : '#374151', border: 'none', cursor: 'pointer', fontWeight: dateRange === r ? 600 : 400 }}
                    >
                      {r}
                    </button>
                  ))}
                  {dateRange === 'Tùy chọn' && (
                    <div style={{ padding: '10px 16px', borderTop: '1px solid #f3f4f6' }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                        <input type="date" value={customFrom} onChange={e => setCustomFrom(e.target.value)} style={{ flex: 1, fontSize: 12 }} />
                        <span style={{ fontSize: 11, color: '#9ca3af' }}>—</span>
                        <input type="date" value={customTo} onChange={e => setCustomTo(e.target.value)} style={{ flex: 1, fontSize: 12 }} />
                      </div>
                      <button className="btn btn-primary" style={{ width: '100%', fontSize: 12 }} onClick={() => setDateRangeOpen(false)}>Áp dụng</button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <select value={storeFilter} onChange={e => setStoreFilter(e.target.value)} style={{ fontSize: 12.5 }}>
            <option value="all">Tất cả cơ sở</option>
            {retailStores.map(s => <option key={s.id} value={s.code}>{s.name}</option>)}
          </select>

          <button className="btn btn-secondary" style={{ fontSize: 12 }}>↻ Làm mới</button>
          <button className="btn btn-secondary" style={{ fontSize: 12 }}>📥 Xuất báo cáo</button>
        </div>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: 12, marginBottom: 24 }}>
        {[
          { label: 'Ca đang mở', value: openShifts.length.toString(), color: '#10b981', urgent: false },
          { label: 'Tổng tiền trong két', value: fmt(totalCashInRegisters), color: '#f59e0b', urgent: false },
          { label: 'Ca lệch két (7d)', value: discrepancyShifts.length.toString(), color: discrepancyShifts.length > 0 ? '#ef4444' : '#9ca3af', urgent: discrepancyShifts.length > 0 },
          { label: 'Hao hụt hôm nay', value: fmt(totalWasteLoss), color: '#8b5cf6', urgent: totalWasteLoss > 50000 },
          { label: 'Cảnh báo bất thường', value: fraudAlerts.filter(f => !f.handled).length.toString(), color: '#ef4444', urgent: true },
          { label: 'Tồn kho chạm đáy', value: storeLowStock.reduce((s, x) => s + x.lowItems.length, 0).toString(), color: '#6366f1', urgent: storeLowStock.length > 0 },
        ].map(k => (
          <div key={k.label} className="stat-card" style={{ borderLeft: k.urgent ? `3px solid ${k.color}` : '1px solid #e5e7eb', paddingLeft: k.urgent ? 13 : 16, position: 'relative' }}>
            {k.urgent && k.value !== '0' && (
              <div style={{ position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderRadius: '50%', background: k.color, animation: 'pulse 1.4s ease-in-out infinite' }} />
            )}
            <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{k.label}</div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 700, color: k.color, marginBottom: 4 }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Store status cards — Hỗ trợ Drilldown vào hóa đơn hủy */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12, marginBottom: 24 }}>
        {retailStores.filter(s => storeFilter === 'all' || s.code === storeFilter).map(store => {
          const storeOpenShifts = openShifts.filter(s => s.storeId === store.id)
          const storeRevToday = shifts.filter(s => s.storeId === store.id && s.date === '2026-08-11').reduce((s, x) => s + x.revenue, 0)
          const storeDisc = discrepancyShifts.filter(s => s.storeId === store.id)
          const storeWaste = wasteData.filter(w => w.branch === store.code)
          const isUrgent = store.lowStockAlerts > 0 || storeDisc.length > 0
          const topColor = store.status === 'active' ? (isUrgent ? '#f59e0b' : '#0ea5a0') : '#d1d5db'
          const cancelledCount = cancelledInvoices.filter(c => c.branchCode === store.code).length

          return (
            <div key={store.id} className="card" style={{ padding: 0, borderTop: `3px solid ${topColor}` }}>
              <div style={{ padding: '14px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f1117' }}>{store.name.replace('Nước Ngon – ', '')}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{store.code} · {store.address?.split(',')[0]}</div>
                  </div>
                  <span className={`badge ${store.status === 'active' ? (storeOpenShifts.length > 0 ? 'badge-green' : 'badge-teal') : 'badge-gray'}`}>
                    {store.status === 'closed' ? 'Tạm đóng' : storeOpenShifts.length > 0 ? `${storeOpenShifts.length} ca mở` : 'Hoạt động'}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
                  <div style={{ background: '#f8fafc', borderRadius: 6, padding: '8px 10px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3 }}>DT hôm nay</div>
                    <div className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#0ea5a0' }}>{fmt(storeRevToday)}</div>
                  </div>

                  <div style={{ background: '#f8fafc', borderRadius: 6, padding: '8px 10px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3 }}>Nhân viên AI check-in</div>
                    <div className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#10b981' }}>{store.staffCount} / {store.staffCount} người</div>
                  </div>

                  <div style={{ background: '#f8fafc', borderRadius: 6, padding: '8px 10px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3 }}>Tiền két đang giữ</div>
                    <div className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#f59e0b' }}>
                      {storeOpenShifts.length > 0 ? fmt(storeOpenShifts.reduce((s, x) => s + x.theoreticalCash, 0)) : '—'}
                    </div>
                  </div>

                  {/* Bấm vào để xem danh sách đơn hủy */}
                  <div
                    onClick={() => setViewingCancelStoreCode(store.code)}
                    style={{ background: '#fef2f2', borderRadius: 6, padding: '8px 10px', cursor: 'pointer', border: '1px solid #fecaca' }}
                    title="Bấm để xem chi tiết hóa đơn hủy"
                  >
                    <div style={{ fontSize: 10, color: '#991b1b', marginBottom: 3, display: 'flex', justifyContent: 'space-between' }}>
                      <span>Hóa đơn hủy hôm nay</span>
                      <span>🔍</span>
                    </div>
                    <div className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#ef4444' }}>
                      {cancelledCount} đơn
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#6b7280', marginBottom: storeDisc.length > 0 ? 8 : 0 }}>
                  <span>Hao hụt: <strong className="mono">{fmt(storeWaste.reduce((s, w) => s + w.loss, 0))}</strong></span>
                  <span>Kho: {store.lowStockAlerts > 0 ? <strong style={{ color: '#ef4444' }}>{store.lowStockAlerts} mặt hàng</strong> : <strong style={{ color: '#10b981' }}>✓ OK</strong>}</span>
                </div>

                {storeDisc.length > 0 && (
                  <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: 6, padding: '6px 10px', fontSize: 12, color: '#991b1b', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>⚠</span><span>{storeDisc.length} ca lệch két cần đối soát</span>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 20, overflowX: 'auto' }}>
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{ padding: '9px 16px', fontSize: 13, fontWeight: tab === t.id ? 600 : 400, color: tab === t.id ? '#0ea5a0' : '#6b7280', background: 'none', border: 'none', borderBottom: tab === t.id ? '2px solid #0ea5a0' : '2px solid transparent', cursor: 'pointer', marginBottom: -1, fontFamily: 'inherit', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            {t.label}
            {t.badge !== undefined && t.badge > 0 && (
              <span style={{ background: tab === t.id ? '#0ea5a0' : '#ef4444', color: '#fff', borderRadius: 9999, fontSize: 10, fontWeight: 700, padding: '1px 6px' }}>{t.badge}</span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: Ca làm */}
      {tab === 'shifts' && (
        <div>
          <TabToolbar tab="shifts" />
          <div className="card-scroll">
            <table style={{ minWidth: 700 }}>
              <thead>
                <tr>
                  <th>Mã ca</th><th>Chi nhánh</th><th>Ngày</th><th>Nhân viên & AI</th><th>Giờ làm</th><th>Trạng thái</th><th>Chênh lệch</th><th></th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.map(s => {
                  const store = stores.find(st => st.id === s.storeId)
                  const disc = s.discrepancy
                  return (
                    <tr key={s.id}>
                      <td className="mono" style={{ fontSize: 11.5, color: '#6b7280' }}>{s.code}</td>
                      <td><span style={{ background: '#ecfdf5', color: '#065f46', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>{store?.code}</span></td>
                      <td className="mono" style={{ fontSize: 12 }}>{s.date}</td>
                      <td>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{s.employee}</div>
                        <div style={{ fontSize: 10.5, marginTop: 2 }}>
                          {s.status === 'open' ? <span style={{ color: '#10b981' }}>⏳ Ca đang mở</span>
                            : <span style={{ color: s.id % 2 === 0 ? '#f59e0b' : '#10b981' }}>{s.id % 2 === 0 ? '⚠ AI: 64% - Cảnh báo' : '✓ AI: 98.5%'}</span>}
                        </div>
                      </td>
                      <td className="mono" style={{ fontSize: 12 }}>{s.start} → {s.status === 'open' ? <span style={{ color: '#10b981', fontWeight: 700 }}>Đang mở</span> : s.end}</td>
                      <td>
                        {s.status === 'open'
                          ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#10b981', fontWeight: 700 }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />Đang mở
                          </span>
                          : <span className="badge badge-gray">Đã đóng</span>}
                      </td>
                      <td>
                        {disc === null ? <span style={{ fontSize: 11.5, color: '#9ca3af' }}>Chưa đóng</span>
                          : disc === 0 ? <span style={{ color: '#10b981', fontWeight: 600, fontSize: 12 }}>✓ Khớp</span>
                            : <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: disc < 0 ? '#ef4444' : '#10b981' }}>{disc > 0 ? '+' : ''}{fmt(disc)}</span>}
                      </td>
                      <td>
                        <button 
                          className="btn btn-secondary" 
                          style={{ fontSize: 11.5, padding: '4px 10px' }} 
                          onClick={() => setShiftDetail({ ...s, storeName: store?.name ?? '' })}
                        >
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Két tiền (Bắt buộc phân loại xử lý differenceStatus) */}
      {tab === 'cash' && (
        <div>
          <TabToolbar tab="cash" />
          {filteredDisc.length === 0
            ? <div style={{ textAlign: 'center', padding: '40px', color: '#10b981', background: '#f0fdf4', borderRadius: 10, border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>✓</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>Không có ca lệch két trong kỳ này</div>
            </div>
            : <div style={{ display: 'grid', gap: 12 }}>
              {filteredDisc.map(s => {
                const store = stores.find(st => st.id === s.storeId)
                const disc = s.discrepancy!
                return (
                  <div key={s.id} className="card" style={{ padding: 20, borderLeft: `4px solid ${disc < 0 ? '#ef4444' : '#10b981'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, flexWrap: 'wrap' }}>
                          <span className="mono" style={{ fontSize: 11.5, color: '#9ca3af' }}>{s.code}</span>
                          <span style={{ background: '#ecfdf5', color: '#065f46', padding: '1px 7px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>{store?.code}</span>
                          <span className="mono" style={{ fontSize: 12, color: '#6b7280' }}>{s.date}</span>
                          <span style={{ background: disc < 0 ? '#fee2e2' : '#dcfce7', color: disc < 0 ? '#991b1b' : '#065f46', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
                            {disc < 0 ? '🔴 Chờ xử lý' : '🟢 Thừa tiền'}
                          </span>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>{s.employee} · {s.start}–{s.end}</div>
                        <div style={{ display: 'flex', gap: 20, fontSize: 13, color: '#6b7280', flexWrap: 'wrap' }}>
                          <span>Két lý thuyết: <strong className="mono">{fmt(s.theoreticalCash)}</strong></span>
                          <span>Thực đếm: <strong className="mono">{s.actualCash !== null ? fmt(s.actualCash) : '—'}</strong></span>
                        </div>
                        {s.explanation && (
                          <div style={{ marginTop: 8, fontSize: 12.5, color: '#6b7280', background: '#f8fafc', padding: '6px 10px', borderRadius: 6 }}>💬 {s.explanation}</div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right', minWidth: 120 }}>
                        <div className="mono" style={{ fontSize: 26, fontWeight: 800, color: disc < 0 ? '#ef4444' : '#10b981' }}>{disc > 0 ? '+' : ''}{fmt(disc)}</div>
                        <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 12 }}>{disc < 0 ? 'Thiếu tiền' : 'Thừa tiền'}</div>
                        <button className="btn btn-primary" style={{ fontSize: 11.5 }} onClick={() => setCashActionModal(s)}>Duyệt xử lý</button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          }
        </div>
      )}

      {/* TAB 3: Hao hụt */}
      {tab === 'waste' && (
        <div>
          <TabToolbar tab="waste" />
          <div className="card-scroll">
            <table style={{ minWidth: 700 }}>
              <thead>
                <tr><th>Chi nhánh</th><th>Nhân viên báo</th><th>Mặt hàng</th><th>Lý do</th><th>Giá trị thiệt hại</th><th>Trạng thái</th><th></th></tr>
              </thead>
              <tbody>
                {filteredWaste.map(w => (
                  <tr key={w.id}>
                    <td><span style={{ background: '#ecfdf5', color: '#065f46', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>{w.branch}</span></td>
                    <td style={{ fontWeight: 500 }}>{w.employee}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{w.item}</div>
                      <div className="mono" style={{ fontSize: 11, color: '#9ca3af' }}>{w.qty} {w.unit}</div>
                    </td>
                    <td><span style={{ fontSize: 12.5, color: w.reason.includes('Đổ vỡ') ? '#f59e0b' : w.reason.includes('hạn') ? '#ef4444' : '#8b5cf6' }}>{w.reason}</span></td>
                    <td className="mono" style={{ fontWeight: 700, color: '#ef4444' }}>{fmt(w.loss)}</td>
                    <td>
                      {w.status === 'pending'
                        ? <span className="badge badge-yellow">Chờ duyệt</span>
                        : <span className="badge badge-green">Đã duyệt</span>}
                    </td>
                    <td>
                      {w.status === 'pending' && (
                        <button className="btn btn-primary" style={{ fontSize: 11, padding: '3px 10px' }} onClick={() => setWasteApproveId(w.id)}>Phê duyệt</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ padding: '12px 16px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, color: '#6b7280' }}>Tổng thiệt hại hôm nay</span>
              <span className="mono" style={{ fontWeight: 700, fontSize: 16, color: '#ef4444' }}>{fmt(totalWasteLoss)}</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Cảnh báo */}
      {tab === 'fraud' && (
        <div>
          <TabToolbar tab="fraud" />
          <div style={{ display: 'grid', gap: 10 }}>
            {filteredFraud.map(f => (
              <div key={f.id} className="card" style={{ padding: 18, borderLeft: `4px solid ${f.level === 'high' ? '#ef4444' : '#f59e0b'}`, opacity: f.handled ? 0.6 : 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
                      <span style={{ background: f.level === 'high' ? '#fee2e2' : '#fef3c7', color: f.level === 'high' ? '#991b1b' : '#92400e', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 700 }}>
                        {f.level === 'high' ? '🔴 RỦI RO CAO' : '🟡 CẢNH BÁO'}
                      </span>
                      <span style={{ background: '#ecfdf5', color: '#065f46', padding: '1px 7px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>{f.branch}</span>
                      <span className="mono" style={{ fontSize: 11, color: '#9ca3af' }}>{f.time}</span>
                      {f.handled && <span className="badge badge-gray">Đã xử lý</span>}
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#0f1117', marginBottom: 4 }}>{f.employee}</div>
                    <div style={{ fontSize: 13, color: '#374151' }}>{f.desc}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    {f.snapshot && <button className="btn btn-secondary" style={{ fontSize: 11 }} onClick={() => setFraudDetail(f)}>🎥 Xem bằng chứng</button>}
                    {!f.handled && <button className="btn btn-danger" style={{ fontSize: 11 }}>✓ Đánh dấu xử lý</button>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: Tồn kho */}
      {tab === 'stock' && (
        <div>
          <TabToolbar tab="stock" />
          {filteredStock.length === 0
            ? <div style={{ textAlign: 'center', padding: '40px', color: '#10b981', background: '#f0fdf4', borderRadius: 10, border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>✓</div>
              <div style={{ fontSize: 15, fontWeight: 600 }}>Tất cả cửa hàng đủ nguyên liệu</div>
            </div>
            : <div style={{ display: 'grid', gap: 12 }}>
              {filteredStock.map(({ store, lowItems }) => (
                <div key={store.id} className="card" style={{ padding: 20, borderLeft: '4px solid #f59e0b' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                    <div style={{ fontSize: 14, fontWeight: 700 }}>🏬 {store.name} <span style={{ fontWeight: 400, color: '#9ca3af', fontSize: 12 }}>· {store.code}</span></div>
                    <span style={{ background: '#fef3c7', color: '#92400e', fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 9999 }}>{lowItems.length} mặt hàng sắp hết</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                    {lowItems.map(ing => (
                      <div key={ing.id} style={{ background: '#fff7ed', border: '1px solid #fed7aa', borderRadius: 8, padding: '6px 12px', fontSize: 12 }}>
                        <span style={{ fontWeight: 600, color: '#c2410c' }}>{ing.name}</span>
                        <span style={{ color: '#9ca3af', marginLeft: 6 }}>— còn {ing.shopStock} {ing.unit}</span>
                      </div>
                    ))}
                  </div>
                  <button className="btn btn-primary" style={{ fontSize: 12 }} onClick={() => { setTransferStore(store.name); setShowTransferModal(true) }}>
                    + Tạo lệnh điều chuyển từ Kho Tổng
                  </button>
                </div>
              ))}
            </div>
          }
        </div>
      )}

      {/* TAB 6: Log hệ thống (Audit Trail) */}
      {tab === 'auditlog' && (
        <div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#0f1117', marginBottom: 2 }}>Nhật ký hệ thống & Audit Trail</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>Ghi nhận toàn bộ thao tác nhân viên và sự kiện hệ thống theo thời gian thực</div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: 'Tất cả log', count: auditLog.length },
                { key: 'danger', label: '🔴 Nguy hiểm', count: auditLog.filter(l => l.level === 'danger').length },
                { key: 'warn', label: '🟡 Cảnh báo', count: auditLog.filter(l => l.level === 'warn').length },
                { key: 'info', label: '🔵 Thông tin', count: auditLog.filter(l => l.level === 'info').length },
              ].map(f => (
                <button
                  key={f.key}
                  onClick={() => setLogLevelFilter(f.key as typeof logLevelFilter)}
                  style={{ padding: '5px 12px', fontSize: 12, fontWeight: logLevelFilter === f.key ? 600 : 400, background: logLevelFilter === f.key ? '#0ea5a0' : '#f4f6f8', color: logLevelFilter === f.key ? '#fff' : '#6b7280', border: 'none', borderRadius: 9999, cursor: 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 5 }}
                >
                  {f.label}
                  <span style={{ background: logLevelFilter === f.key ? 'rgba(255,255,255,0.25)' : '#e5e7eb', borderRadius: 9999, padding: '0 5px', fontSize: 10.5, fontWeight: 700 }}>{f.count}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            <input
              type="search"
              placeholder="🔍 Tìm kiếm theo mã đơn, nhân viên, nội dung..."
              value={logSearch}
              onChange={e => setLogSearch(e.target.value)}
              style={{ flex: 1, minWidth: 200, fontSize: 12.5 }}
            />
            <select value={logBranchFilter} onChange={e => setLogBranchFilter(e.target.value)} style={{ fontSize: 12.5 }}>
              <option value="all">Tất cả chi nhánh</option>
              <option value="CN-01">CN-01 · Q.1</option>
              <option value="CN-02">CN-02 · P.Nhuận</option>
            </select>
            <select value={logActionFilter} onChange={e => setLogActionFilter(e.target.value)} style={{ fontSize: 12.5 }}>
              <option value="all">Loại hành động</option>
              <option value="checkin">Điểm danh AI</option>
              <option value="cancel">Hủy đơn</option>
              <option value="cash">Mở két</option>
              <option value="pin">Nhập sai PIN</option>
              <option value="waste">Báo hao hụt</option>
              <option value="shift">Mở/Đóng ca</option>
            </select>
          </div>

          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ minWidth: 900, width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f8fafc' }}>
                  <tr>
                    {['Thời gian', 'Chi nhánh', 'Nhân viên & Thiết bị', 'Hành động', 'Chi tiết nội dung', 'Xác thực AI', 'Mức độ', ''].map(h => (
                      <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: 10.5, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLog.map((l, i) => (
                    <tr key={l.id} style={{ borderBottom: i < filteredLog.length - 1 ? '1px solid #f9fafb' : 'none', cursor: 'pointer', transition: 'background 0.12s' }}
                      onMouseEnter={e => (e.currentTarget.style.background = '#fafbff')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>
                        <div style={{ fontFamily: 'monospace', fontSize: 12.5, fontWeight: 700, color: '#0f1117' }}>{l.time}</div>
                        <div style={{ fontSize: 10, color: '#9ca3af', marginTop: 1 }}>{l.date}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ background: '#ecfdf5', color: '#065f46', padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>{l.branch} · {l.branch === 'CN-01' ? 'Q.1' : 'P.Nhuận'}</span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <div style={{ width: 26, height: 26, borderRadius: '50%', background: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: '#0369a1', flexShrink: 0 }}>
                            {l.employee[0]}
                          </div>
                          <div>
                            <div style={{ fontSize: 12.5, fontWeight: 500 }}>{l.employee}</div>
                            <div style={{ fontSize: 10.5, color: '#9ca3af', fontFamily: 'monospace' }}>{l.device}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          background: l.actionType === 'cancel' ? '#fee2e2' : l.actionType === 'checkin' ? '#f0fdf4' : l.actionType === 'waste' ? '#fff7ed' : l.actionType === 'pin' ? '#fef2f2' : '#f4f6f8',
                          color: l.actionType === 'cancel' ? '#991b1b' : l.actionType === 'checkin' ? '#065f46' : l.actionType === 'waste' ? '#c2410c' : l.actionType === 'pin' ? '#991b1b' : '#374151',
                          padding: '2px 8px', borderRadius: 6, fontSize: 11.5, fontWeight: 600, whiteSpace: 'nowrap'
                        }}>
                          {l.action}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: 12, color: '#6b7280', maxWidth: 200 }}>{l.detail}</td>
                      <td style={{ padding: '12px 14px' }}>
                        {l.aiConf !== null ? (
                          <span style={{
                            background: l.aiConf >= 80 ? '#f0fdf4' : '#fff7ed',
                            color: l.aiConf >= 80 ? '#065f46' : '#c2410c',
                            padding: '2px 7px', borderRadius: 6, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap'
                          }}>
                            {l.aiConf >= 80 ? '✓' : '⚠'} AI: {l.aiConf}%
                          </span>
                        ) : l.hasPhoto ? (
                          <span style={{ fontSize: 11, color: '#6b7280' }}>📷 Có ảnh</span>
                        ) : <span style={{ color: '#e5e7eb', fontSize: 12 }}>—</span>}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{
                          background: l.level === 'danger' ? '#fee2e2' : l.level === 'warn' ? '#fef3c7' : '#eff6ff',
                          color: l.level === 'danger' ? '#991b1b' : l.level === 'warn' ? '#92400e' : '#1e40af',
                          padding: '2px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap'
                        }}>
                          {l.level === 'danger' ? '🔴 Nguy hiểm' : l.level === 'warn' ? '🟡 Cảnh báo' : '🔵 Thông tin'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <button
                          style={{ background: 'none', border: '1px solid #e5e7eb', borderRadius: 6, cursor: 'pointer', padding: '4px 8px', fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}
                          onClick={() => setLogDrawer(l)}
                        >
                          👁
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL DUYỆT XỬ LÝ LỆCH KÉT (CHẾ ĐỘ CHUẨN POSTGRESQL SCHEMA)
      ========================================================= */}
      {cashActionModal && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 480, boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 700 }}>Xử lý chênh lệch két tiền</div>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{cashActionModal.code} · {cashActionModal.employee}</div>
                </div>
                <button onClick={() => setCashActionModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
              </div>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#991b1b', fontWeight: 600 }}>Số tiền lệch thực tế</span>
                <span className="mono" style={{ fontSize: 20, fontWeight: 800, color: '#ef4444' }}>{fmt(Math.abs(cashActionModal.discrepancy ?? 0))}</span>
              </div>

              <div style={{ marginBottom: 12, fontSize: 13, fontWeight: 600, color: '#374151' }}>
                Chọn phương án quyết toán (PostgreSQL `differenceStatus`):
              </div>

              {[
                {
                  value: 'deductSalary',
                  label: '💸 Trừ vào lương nhân viên (deductSalary)',
                  desc: `Chuyển ${fmt(Math.abs(cashActionModal.discrepancy ?? 0))} vào mục khấu trừ lương kỳ này`
                },
                {
                  value: 'storeExpense',
                  label: '📝 Hạch toán vào chi phí quán (storeExpense)',
                  desc: 'Tự động tạo bản ghi operatingExpense loại lossWaste do quán chịu'
                },
                {
                  value: 'refundCustomer',
                  label: '↩️ Hoàn trả khách hàng (refundCustomer)',
                  desc: 'Áp dụng cho trường hợp thu thừa tiền của khách khi đối soát bill'
                },
              ].map(opt => (
                <label key={opt.value} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px', background: differenceStatusChoice === opt.value ? '#eff6ff' : '#f8fafc', borderRadius: 8, marginBottom: 8, cursor: 'pointer', border: `1.5px solid ${differenceStatusChoice === opt.value ? '#3b82f6' : '#e5e7eb'}` }}>
                  <input
                    type="radio"
                    name="differenceStatus"
                    value={opt.value}
                    checked={differenceStatusChoice === opt.value}
                    onChange={() => setDifferenceStatusChoice(opt.value as any)}
                    style={{ marginTop: 2, accentColor: '#0ea5a0' }}
                  />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#111827' }}>{opt.label}</div>
                    <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 2 }}>{opt.desc}</div>
                  </div>
                </label>
              ))}

              <div style={{ marginTop: 14 }}>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Biên bản giải trình & Ý kiến chủ chuỗi</label>
                <textarea
                  placeholder="Ghi nhận căn cứ xử lý..."
                  rows={2}
                  value={cashResolutionNote}
                  onChange={e => setCashResolutionNote(e.target.value)}
                  style={{ width: '100%', resize: 'vertical', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, padding: '6px 10px', outline: 'none' }}
                />
              </div>
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCashActionModal(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={() => {
                alert(`Đã cập nhật trạng thái lệch két thành [${differenceStatusChoice}] cho ca ${cashActionModal.code}!`)
                setCashActionModal(null)
              }}>
                ✓ Lưu quyết toán
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          POP-UP XEM NHANH DANH SÁCH HÓA ĐƠN HỦY CỦA CHI NHÁNH
      ========================================================= */}
      {viewingCancelStoreCode && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 620, maxHeight: '85vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#b91c1c', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>🚨 Danh sách hóa đơn hủy hôm nay</span>
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  Chi nhánh: {viewingCancelStoreCode}
                </div>
              </div>
              <button onClick={() => setViewingCancelStoreCode(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#9ca3af' }}>×</button>
            </div>

            <div style={{ padding: '16px 20px', overflowY: 'auto', flex: 1 }}>
              {cancelledInvoices.filter(c => c.branchCode === viewingCancelStoreCode).length === 0 ? (
                <div style={{ textAlign: 'center', padding: 30, color: '#9ca3af' }}>Không có hóa đơn hủy nào hôm nay.</div>
              ) : (
                <div style={{ display: 'grid', gap: 10 }}>
                  {cancelledInvoices.filter(c => c.branchCode === viewingCancelStoreCode).map(inv => (
                    <div key={inv.id} style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#991b1b', fontSize: 13 }}>{inv.code}</span>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#dc2626' }}>{fmt(inv.totalAmount)}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#4b5563', marginBottom: 4 }}>
                        <strong>Món:</strong> {inv.items}
                      </div>
                      <div style={{ fontSize: 12, color: '#991b1b', marginBottom: 6 }}>
                        <strong>Lý do hủy:</strong> <em>{inv.cancelReason}</em>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9ca3af', borderTop: '1px dashed #fca5a5', paddingTop: 6 }}>
                        <span>NV thực hiện: <strong>{inv.employeeName}</strong></span>
                        <span>{inv.cancelledAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', background: '#fafbfc' }}>
              <button className="btn btn-secondary" onClick={() => setViewingCancelStoreCode(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL CHI TIẾT CA LÀM — CÓ NÚT ĐÓNG CA NẾU ĐANG MỞ
      ========================================================= */}
      {shiftDetail && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 540, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            
            {/* Header Modal */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 17, fontWeight: 700, color: '#111827' }}>Chi tiết ca làm</span>
                  {shiftDetail.status === 'open' ? (
                    <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 9999, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block', animation: 'pulse 1.5s infinite' }} />
                      ĐANG MỞ
                    </span>
                  ) : (
                    <span style={{ background: '#f3f4f6', color: '#6b7280', fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 9999 }}>
                      ĐÃ ĐÓNG
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{shiftDetail.code} · {shiftDetail.storeName}</div>
              </div>
              <button 
                onClick={() => {
                  setShiftDetail(null)
                  setIsClosingInDetail(false)
                }} 
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: '20px 24px' }}>
              {/* Lưới thông số tài chính của ca */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                {[
                  { label: 'Nhân viên', value: shiftDetail.employee },
                  { label: 'Ngày & Giờ', value: `${shiftDetail.date} · ${shiftDetail.start} → ${shiftDetail.status === 'open' ? 'Hiện tại' : shiftDetail.end}` },
                  { label: 'Két đầu ca', value: fmt(shiftDetail.openingBalance) },
                  { label: 'Tiền mặt POS', value: fmt(shiftDetail.cash) },
                  { label: 'Chuyển khoản', value: fmt(shiftDetail.transfer) },
                  { label: 'Két lý thuyết', value: fmt(shiftDetail.theoreticalCash) },
                  { label: 'Két thực đếm', value: shiftDetail.actualCash !== null ? fmt(shiftDetail.actualCash) : (shiftDetail.status === 'open' ? 'Chưa chốt két' : '—') },
                  { 
                    label: 'Chênh lệch', 
                    value: shiftDetail.discrepancy === null 
                      ? (shiftDetail.status === 'open' ? 'Đang hoạt động' : '—') 
                      : shiftDetail.discrepancy === 0 ? '±0 Khớp' 
                      : `${shiftDetail.discrepancy > 0 ? '+' : ''}${fmt(shiftDetail.discrepancy)}` 
                  },
                ].map(k => (
                  <div key={k.label} style={{ background: '#f8fafc', borderRadius: 7, padding: '10px 12px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k.label}</div>
                    <div className="mono" style={{ fontSize: 13.5, fontWeight: 600, color: '#0f1117' }}>{k.value}</div>
                  </div>
                ))}
              </div>

              {shiftDetail.explanation && (
                <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#92400e', marginBottom: 16 }}>
                  💬 <strong>Giải trình:</strong> {shiftDetail.explanation}
                </div>
              )}

              {/* Form chốt két đóng ca nếu ca đang mở và đã bấm nút đóng ca */}
              {isClosingInDetail && shiftDetail.status === 'open' && (
                <div style={{ background: '#fff5f5', border: '1.5px solid #fecaca', borderRadius: 8, padding: 16, marginTop: 10 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#b91c1c', marginBottom: 6 }}>
                    🔒 Chốt két & Kết thúc ca làm việc
                  </div>
                  <div style={{ fontSize: 12, color: '#7f1d1d', marginBottom: 12 }}>
                    Tiền trong két theo hệ thống ghi nhận là <strong>{fmt(shiftDetail.theoreticalCash)}</strong>. Nhập số tiền thực tế nhân viên bàn giao:
                  </div>

                  <div style={{ marginBottom: 10 }}>
                    <label style={{ display: 'block', fontSize: 12, color: '#374151', fontWeight: 600, marginBottom: 4 }}>
                      Số tiền thực đếm trong két (₫) *
                    </label>
                    <input
                      type="number"
                      placeholder="VD: 1700000"
                      value={closingActualCashInput}
                      onChange={e => setClosingActualCashInput(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', fontSize: 13.5, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                    />
                  </div>

                  {closingActualCashInput && (
                    <div style={{ fontSize: 12.5, marginBottom: 10, color: '#4b5563' }}>
                      Chênh lệch: <strong className="mono" style={{ color: Number(closingActualCashInput) - shiftDetail.theoreticalCash < 0 ? '#dc2626' : '#16a34a' }}>
                        {Number(closingActualCashInput) - shiftDetail.theoreticalCash >= 0 ? '+' : ''}
                        {fmt(Number(closingActualCashInput) - shiftDetail.theoreticalCash)}
                      </strong>
                    </div>
                  )}

                  <div style={{ marginBottom: 12 }}>
                    <label style={{ display: 'block', fontSize: 12, color: '#374151', fontWeight: 600, marginBottom: 4 }}>
                      Ghi chú đóng ca (Tùy chọn)
                    </label>
                    <input
                      type="text"
                      placeholder="Chủ chuỗi cưỡng chế đóng ca từ xa / Đóng ca thay nhân viên..."
                      value={closingNoteInput}
                      onChange={e => setClosingNoteInput(e.target.value)}
                      style={{ width: '100%', padding: '6px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      onClick={() => setIsClosingInDetail(false)}
                      style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 12px', borderRadius: 4, fontSize: 12, cursor: 'pointer' }}
                    >
                      Hủy bỏ
                    </button>
                    <button
                      onClick={() => {
                        const actualVal = Number(closingActualCashInput) || 0
                        const diffVal = actualVal - shiftDetail.theoreticalCash
                        
                        // Cập nhật trạng thái ca trong modal
                        setShiftDetail({
                          ...shiftDetail,
                          status: 'closed',
                          end: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
                          actualCash: actualVal,
                          discrepancy: diffVal,
                          explanation: closingNoteInput || (diffVal !== 0 ? 'Đóng ca từ xa qua Chain Monitor' : null)
                        })

                        setIsClosingInDetail(false)
                        alert(`Đã đóng thành công ca làm ${shiftDetail.code}!`)
                      }}
                      style={{ border: 'none', background: '#dc2626', color: '#fff', padding: '6px 16px', borderRadius: 4, fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Xác nhận đóng ca
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal: Có nút ĐÓNG CA NẾU ĐANG MỞ */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                {shiftDetail.status === 'open' && !isClosingInDetail && (
                  <button 
                    className="btn btn-danger" 
                    style={{ fontSize: 12, padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 5 }}
                    onClick={() => {
                      setIsClosingInDetail(true)
                      setClosingActualCashInput(String(shiftDetail.theoreticalCash))
                    }}
                  >
                    🔒 Đóng ca làm này
                  </button>
                )}
              </div>

              <button 
                className="btn btn-secondary" 
                onClick={() => {
                  setShiftDetail(null)
                  setIsClosingInDetail(false)
                }}
              >
                Đóng
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Fraud evidence modal */}
      {fraudDetail && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 500, boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>Bằng chứng điểm danh AI</div>
                <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{fraudDetail.branch} · {fraudDetail.employee} · {fraudDetail.time}</div>
              </div>
              <button onClick={() => setFraudDetail(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                <div style={{ background: '#f3f4f6', borderRadius: 10, aspectRatio: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>
                  📷<div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>Snapshot webcam</div>
                </div>
                <div style={{ background: '#f3f4f6', borderRadius: 10, aspectRatio: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>
                  👤<div style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>Ảnh hồ sơ NV</div>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                {[
                  { label: 'Độ tin cậy AI', value: '64%', color: '#f59e0b' },
                  { label: 'Liveness check', value: 'Passed', color: '#10b981' },
                  { label: 'Thời gian quét', value: fraudDetail.time, color: '#374151' },
                  { label: 'Mã POS', value: 'POS-03', color: '#374151' },
                ].map(k => (
                  <div key={k.label} style={{ background: '#f8fafc', borderRadius: 7, padding: '10px 12px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 2 }}>{k.label}</div>
                    <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: k.color }}>{k.value}</div>
                  </div>
                ))}
              </div>
              <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#92400e' }}>
                ⚠ Confidence 64% thấp hơn ngưỡng 70%. Đề nghị xác minh thủ công.
              </div>
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setFraudDetail(null)}>Đóng</button>
              <button className="btn btn-danger" onClick={() => setFraudDetail(null)}>✓ Đã xử lý</button>
            </div>
          </div>
        </div>
      )}

      {/* Waste approve modal */}
      {wasteApproveId && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 440, boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ fontSize: 17, fontWeight: 700 }}>Phê duyệt hao hụt — Ghi vào OPEX</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Mã phiếu: {wasteApproveId}</div>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ background: '#f0fdf4', border: '1px solid #a7f3d0', borderRadius: 8, padding: '12px 14px', marginBottom: 16, fontSize: 13, color: '#065f46' }}>
                Khoản thiệt hại <strong className="mono">{fmt(wasteData.find(w => w.id === wasteApproveId)?.loss ?? 0)}</strong> sẽ được hạch toán vào <strong>Chi phí vận hành (OPEX)</strong> của cơ sở và tự động cập nhật vào P&L kỳ này.
              </div>
              <textarea placeholder="Ghi chú phê duyệt (tùy chọn)..." rows={2} style={{ width: '100%', fontSize: 13, resize: 'vertical' }} />
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setWasteApproveId(null)}>Hủy</button>
              <button className="btn btn-primary" onClick={() => setWasteApproveId(null)}>✓ Phê duyệt & Ghi OPEX</button>
            </div>
          </div>
        </div>
      )}

      {/* Stock transfer modal */}
      {showTransferModal && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 560, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 700 }}>Lập phiếu điều chuyển nhanh</div>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>Từ Kho Tổng → {transferStore}</div>
                </div>
                <button onClick={() => setShowTransferModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
              </div>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#1e40af' }}>
                📦 Hệ thống đã tự động fill danh sách các mặt hàng đang chạm đáy và số lượng đề xuất
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <th style={{ padding: '8px 0', textAlign: 'left', fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>Mặt hàng</th>
                    <th style={{ padding: '8px 0', textAlign: 'right', fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>Tồn hiện tại</th>
                    <th style={{ padding: '8px 0', textAlign: 'right', fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>SL đề xuất</th>
                    <th style={{ padding: '8px 0', textAlign: 'right', fontSize: 11, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>SL yêu cầu</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockItems.map(item => (
                    <tr key={item.name} style={{ borderBottom: '1px solid #f9fafb' }}>
                      <td style={{ padding: '12px 0', fontSize: 13.5, fontWeight: 500 }}>{item.name}</td>
                      <td style={{ padding: '12px 0', textAlign: 'right' }}>
                        <span className="mono" style={{ fontSize: 12, color: '#ef4444', fontWeight: 600 }}>{item.current} {item.unit}</span>
                      </td>
                      <td style={{ padding: '12px 0', textAlign: 'right' }}>
                        <span className="mono" style={{ fontSize: 12, color: '#0ea5a0' }}>{item.suggest} {item.unit}</span>
                      </td>
                      <td style={{ padding: '12px 0', textAlign: 'right' }}>
                        <input type="number" defaultValue={item.suggest} style={{ width: 70, textAlign: 'right', fontFamily: 'monospace', fontSize: 12 }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 6 }}>Ghi chú điều chuyển</label>
                <textarea placeholder="Lý do điều chuyển gấp..." rows={2} style={{ width: '100%', fontSize: 13, resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setShowTransferModal(false)}>Hủy</button>
              <button className="btn btn-primary" onClick={() => setShowTransferModal(false)}>✓ Xác nhận gửi yêu cầu xuất kho tổng</button>
            </div>
          </div>
        </div>
      )}

      {/* Log drawer */}
      {logDrawer && (
        <>
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.3)', zIndex: 60 }} onClick={() => setLogDrawer(null)} />
          <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: '100%', maxWidth: 420, background: '#fff', zIndex: 61, boxShadow: '-8px 0 32px rgba(0,0,0,0.12)', display: 'flex', flexDirection: 'column', animation: 'slideInRight 0.2s ease' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700 }}>Chi tiết log</div>
                <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>#{logDrawer.id} · {logDrawer.date} {logDrawer.time}</div>
              </div>
              <button onClick={() => setLogDrawer(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
                {[
                  { label: 'Chi nhánh', value: `${logDrawer.branch} · ${logDrawer.branch === 'CN-01' ? 'Q.1' : 'P.Nhuận'}` },
                  { label: 'Thiết bị', value: logDrawer.device },
                  { label: 'Nhân viên', value: logDrawer.employee },
                  { label: 'Hành động', value: logDrawer.action },
                  { label: 'IP mạng', value: '192.168.1.' + (logDrawer.id + 100) },
                  { label: 'Mã phiên ca', value: '#SH-00' + logDrawer.id },
                ].map(k => (
                  <div key={k.label} style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f1117' }}>{k.value}</div>
                  </div>
                ))}
              </div>

              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Chi tiết nội dung</div>
                <div style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: '#374151', lineHeight: 1.6 }}>{logDrawer.detail}</div>
              </div>

              {logDrawer.aiConf !== null && (
                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Điểm danh AI</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
                    <div style={{ background: '#f3f4f6', borderRadius: 10, aspectRatio: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 32 }}>📷</span>
                      <span style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>Snapshot POS</span>
                    </div>
                    <div style={{ background: '#f3f4f6', borderRadius: 10, aspectRatio: '1', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 32 }}>👤</span>
                      <span style={{ fontSize: 10, color: '#9ca3af', marginTop: 4 }}>Ảnh hồ sơ</span>
                    </div>
                  </div>
                  <div style={{ background: logDrawer.aiConf >= 80 ? '#f0fdf4' : '#fff7ed', border: `1px solid ${logDrawer.aiConf >= 80 ? '#a7f3d0' : '#fcd34d'}`, borderRadius: 8, padding: '10px 14px', fontSize: 13, color: logDrawer.aiConf >= 80 ? '#065f46' : '#92400e' }}>
                    Confidence AI: <strong className="mono">{logDrawer.aiConf}%</strong> — {logDrawer.aiConf >= 80 ? 'Đạt ngưỡng ✓' : 'Dưới ngưỡng 70% ⚠'}
                  </div>
                </div>
              )}

              <div>
                <div style={{ fontSize: 12.5, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Mức độ rủi ro</div>
                <span style={{
                  background: logDrawer.level === 'danger' ? '#fee2e2' : logDrawer.level === 'warn' ? '#fef3c7' : '#eff6ff',
                  color: logDrawer.level === 'danger' ? '#991b1b' : logDrawer.level === 'warn' ? '#92400e' : '#1e40af',
                  padding: '4px 12px', borderRadius: 9999, fontSize: 12, fontWeight: 700
                }}>
                  {logDrawer.level === 'danger' ? '🔴 Nguy hiểm' : logDrawer.level === 'warn' ? '🟡 Cảnh báo' : '🔵 Thông tin bình thường'}
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        @keyframes pulse { 0%, 100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(1.4); } }
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </div>
  )
}