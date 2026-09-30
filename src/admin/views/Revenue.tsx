import { useState, useMemo } from 'react'
import { stores } from '../data/mockData'
import AdaptiveChart, { DataPoint } from '../components/AdaptiveChart'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }
function fmtM(n: number) { return (n / 1000000).toFixed(1) + 'tr' }

type TabType = 'pnl' | 'channels' | 'ledger' | 'hourly'

type CashLedgerEntry = {
  id: string
  time: string
  date: string
  storeName: string
  type: 'IN' | 'OUT'
  category: string
  amount: number
  creator: string
  note: string
}

const channelMix = [
  { label: 'Tại quán (Dine-in)', pct: 45, rev: 83250000, color: '#00a884' },
  { label: 'Mang đi (Takeaway)', pct: 35, rev: 64750000, color: '#0284c7' },
  { label: 'Giao hàng App (Shopee/Grab)', pct: 20, rev: 37000000, color: '#f59e0b' },
]

const initialLedger: CashLedgerEntry[] = [
  { id: 'PC-260909-01', date: '2026-09-09', time: '08:30', storeName: 'Cơ sở 1 – Q.1', type: 'OUT', category: 'Mua đá bi ngoài', amount: 60000, creator: 'Trần Thị Mai', note: 'Máy làm đá quá tải đầu giờ sáng' },
  { id: 'PC-260909-02', date: '2026-09-09', time: '14:15', storeName: 'Cơ sở 2 – P.Nhuận', type: 'OUT', category: 'Sửa vòi bồn rửa quầy bar', amount: 150000, creator: 'Đặng Thảo Vy', note: 'Thợ thay van khóa nước' },
  { id: 'PC-260908-01', date: '2026-09-08', time: '17:00', storeName: 'Cơ sở 1 – Q.1', type: 'OUT', category: 'Văn phòng phẩm & Giấy in bill', amount: 120000, creator: 'Nguyễn Thị Lan', note: 'Mua 5 cuộn giấy in bill K80' },
  { id: 'PT-260908-01', date: '2026-09-08', time: '22:30', storeName: 'Cơ sở 1 – Q.1', type: 'IN', category: 'Thu tiền bán phế liệu vỏ lon', amount: 85000, creator: 'Trần Thị Mai', note: 'Thanh lý 2 bao vỏ lon sữa đặc' },
]

const hourlyHeatmap = [
  { hour: '07h', orders: 15, rev: 540000 },
  { hour: '08h', orders: 42, rev: 1580000 },
  { hour: '09h', orders: 68, rev: 2650000 },
  { hour: '10h', orders: 55, rev: 2100000 },
  { hour: '11h', orders: 32, rev: 1200000 },
  { hour: '12h', orders: 25, rev: 950000 },
  { hour: '13h', orders: 20, rev: 760000 },
  { hour: '14h', orders: 28, rev: 1080000 },
  { hour: '15h', orders: 36, rev: 1380000 },
  { hour: '16h', orders: 30, rev: 1150000 },
  { hour: '17h', orders: 34, rev: 1300000 },
  { hour: '18h', orders: 48, rev: 1850000 },
  { hour: '19h', orders: 72, rev: 2850000 },
  { hour: '20h', orders: 78, rev: 3100000 },
  { hour: '21h', orders: 52, rev: 1980000 },
  { hour: '22h', orders: 18, rev: 680000 },
]

interface Props {
  storeId?: number
  storeName?: string
}

export default function Revenue({ storeId, storeName }: Props) {
  const [selectedScope, setSelectedScope] = useState<string>(storeId ? String(storeId) : 'all')
  const [period, setPeriod] = useState<'today' | '7days' | 'month' | 'quarter' | 'custom'>('month')
  const [startDate, setStartDate] = useState('2026-08-01')
  const [endDate, setEndDate] = useState('2026-09-03')
  const [activeTab, setActiveTab] = useState<TabType>('pnl')

  const [showExpenseModal, setShowExpenseModal] = useState(false)
  const [expenseCat, setExpenseCat] = useState('Mua đá bi ngoài')
  const [expenseAmount, setExpenseAmount] = useState('')
  const [expenseNote, setExpenseNote] = useState('')
  const [ledgerData, setLedgerData] = useState<CashLedgerEntry[]>(initialLedger)

  const isAll = selectedScope === 'all'
  const currentStoreObj = stores.find(s => String(s.id) === selectedScope)
  const displayScopeName = isAll ? 'Toàn bộ cơ sở (Chuỗi)' : currentStoreObj?.name || storeName || 'Cơ sở'

  const handleQuickPeriod = (p: 'today' | '7days' | 'month' | 'quarter') => {
    setPeriod(p)
    const today = '2026-09-09'
    if (p === 'today') {
      setStartDate(today)
      setEndDate(today)
    } else if (p === '7days') {
      setStartDate('2026-09-03')
      setEndDate(today)
    } else if (p === 'month') {
      setStartDate('2026-08-01')
      setEndDate(today)
    } else if (p === 'quarter') {
      setStartDate('2026-07-01')
      setEndDate(today)
    }
  }

  const pnl = useMemo(() => {
    const ratio = isAll ? 1.0 : selectedScope === '2' ? 0.68 : 0.32

    const grossRev = Math.round(198000000 * ratio)
    const discountVoucher = Math.round(5800000 * ratio)
    const appCommission = Math.round(7200000 * ratio)
    const netRev = grossRev - discountVoucher - appCommission

    const cogs = Math.round(netRev * 0.32)
    const grossProfit = netRev - cogs
    const grossMargin = ((grossProfit / netRev) * 100).toFixed(1)

    const labor = Math.round(42500000 * ratio)
    const opex = Math.round(35000000 * ratio)
    const totalExpenses = cogs + labor + opex

    const netProfit = netRev - labor - opex - cogs
    const netMargin = ((netProfit / netRev) * 100).toFixed(1)

    const cash = Math.round(netRev * 0.52)
    const bank = Math.round(netRev * 0.38)
    const eWallet = netRev - cash - bank

    return {
      grossRev,
      discountVoucher,
      appCommission,
      netRev,
      cogs,
      grossProfit,
      grossMargin,
      labor,
      opex,
      totalExpenses,
      netProfit,
      netMargin,
      cash,
      bank,
      eWallet,
    }
  }, [isAll, selectedScope])

  const chartData: DataPoint[] = useMemo(() => {
    const start = new Date(startDate)
    const end = new Date(endDate)
    const diffTime = Math.abs(end.getTime() - start.getTime())
    const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1)
    const res: DataPoint[] = []

    for (let i = 0; i < diffDays; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const dayOfWeek = d.getDay()
      const mult = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.45 : 1.0
      const wave = Math.sin((i / diffDays) * Math.PI * 4) * 420000

      const day = String(d.getDate()).padStart(2, '0')
      const month = String(d.getMonth() + 1).padStart(2, '0')

      res.push({
        date: `${d.getFullYear()}-${month}-${day}`,
        label: `${day}/${month}`,
        cn01: Math.round((3600000 + wave + ((i * 123) % 650000)) * mult),
        cn02: Math.round((1600000 + (wave * 0.45) + ((i * 79) % 350000)) * mult),
      })
    }
    return res
  }, [startDate, endDate])

  const maxHourlyOrders = Math.max(...hourlyHeatmap.map(h => h.orders))

  const handleAddExpense = () => {
    const amt = parseFloat(expenseAmount)
    if (isNaN(amt) || amt <= 0) {
      alert('Vui lòng nhập số tiền hợp lệ!')
      return
    }
    const newEntry: CashLedgerEntry = {
      id: `PC-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString().slice(0, 10),
      time: new Date().toTimeString().slice(0, 5),
      storeName: displayScopeName,
      type: 'OUT',
      category: expenseCat,
      amount: amt,
      creator: 'Quản lý cơ sở',
      note: expenseNote.trim() || 'Chi phát sinh tại quán',
    }
    setLedgerData([newEntry, ...ledgerData])
    setShowExpenseModal(false)
    setExpenseAmount('')
    setExpenseNote('')
  }

  return (
    <div style={{ padding: '16px 24px', color: '#1f2937', width: '100%', boxSizing: 'border-box' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>💰</span>
            <h1 style={{ fontSize: 19, fontWeight: 700, color: '#111827', margin: 0 }}>
              Báo Cáo Doanh Thu & Tài Chính Chi Tiết
            </h1>
            <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>
              {displayScopeName}
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>
            Phân tích bóc tách P&L lãi/lỗ, cơ cấu kênh bán, dòng tiền thực nhận và sổ quỹ chi phí
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => alert('Đã xuất báo cáo P&L ra file Excel thành công!')}
            style={{
              background: '#fff', border: '1px solid #d1d5db', color: '#374151', padding: '6px 12px',
              borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
            }}
          >
            📥 Xuất Excel Kế toán
          </button>
          <button
            onClick={() => setShowExpenseModal(true)}
            style={{
              background: '#dc2626', color: '#fff', border: 'none', padding: '6px 14px',
              borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5,
            }}
          >
            - Lập phiếu chi tại quầy
          </button>
        </div>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 14px', marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>PHẠM VI XEM:</span>
          <select
            value={selectedScope}
            onChange={e => setSelectedScope(e.target.value)}
            style={{ padding: '5px 10px', fontSize: 12.5, fontWeight: 600, color: '#065f46', border: '1.5px solid #00a884', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">🌐 Toàn bộ cơ sở (Toàn chuỗi)</option>
            {stores.filter(s => s.type === 'retail').map(s => (
              <option key={s.id} value={s.id}>🏬 {s.name}</option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {[
              { id: 'today', label: 'Hôm nay' },
              { id: '7days', label: '7 ngày' },
              { id: 'month', label: 'Tháng này' },
              { id: 'quarter', label: 'Quý này' },
            ].map(btn => {
              const isActive = period === btn.id
              return (
                <button
                  key={btn.id}
                  onClick={() => handleQuickPeriod(btn.id as any)}
                  style={{
                    padding: '4px 10px', fontSize: 12, fontWeight: isActive ? 600 : 500, borderRadius: 5,
                    border: `1px solid ${isActive ? '#00a884' : '#e2e8f0'}`,
                    background: isActive ? '#00a884' : '#f8fafc',
                    color: isActive ? '#fff' : '#4b5563',
                    cursor: 'pointer',
                  }}
                >
                  {btn.label}
                </button>
              )
            })}
          </div>

          <div style={{ width: 1, height: 18, background: '#e5e7eb' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
            <input
              type="date"
              value={startDate}
              onChange={e => { setStartDate(e.target.value); setPeriod('custom') }}
              style={{ border: '1px solid #d1d5db', borderRadius: 4, padding: '3px 6px', fontSize: 11.5 }}
            />
            <span style={{ color: '#9ca3af' }}>–</span>
            <input
              type="date"
              value={endDate}
              onChange={e => { setEndDate(e.target.value); setPeriod('custom') }}
              style={{ border: '1px solid #d1d5db', borderRadius: 4, padding: '3px 6px', fontSize: 11.5 }}
            />
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, marginBottom: 16 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Doanh thu gộp (Gross)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#111827', margin: '3px 0 1px' }}>{fmt(pnl.grossRev)}</div>
          <div style={{ fontSize: 11, color: '#dc2626' }}>Khuyến mãi: -{fmt(pnl.discountVoucher)}</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Doanh thu thuần (Net)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#00a884', margin: '3px 0 1px' }}>{fmt(pnl.netRev)}</div>
          <div style={{ fontSize: 11, color: '#059669' }}>Sau khi trừ voucher & phí sàn App</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Lợi nhuận gộp (Gross Profit)</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0284c7', margin: '3px 0 1px' }}>{fmt(pnl.grossProfit)}</div>
          <div style={{ fontSize: 11, color: '#0369a1' }}>Biên lợi nhuận gộp: {pnl.grossMargin}%</div>
        </div>

        <div style={{ background: '#f0fdf4', border: '1.5px solid #a7f3d0', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>LỢI NHUẬN RÒNG (NET)</span>
            <span style={{ fontSize: 10.5, background: '#d1fae5', color: '#065f46', fontWeight: 700, padding: '1px 6px', borderRadius: 4 }}>
              {pnl.netMargin}%
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 900, color: '#059669', margin: '3px 0 1px' }}>{fmt(pnl.netProfit)}</div>
          <div style={{ fontSize: 11, color: '#065f46' }}>Số tiền thực tế đút túi</div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, borderBottom: '2px solid #e2e8f0', marginBottom: 16 }}>
        {[
          { id: 'pnl', label: '📊 Báo Cáo P&L Phân Tầng' },
          { id: 'channels', label: '💳 Kênh Bán & Đối Soát Dòng Tiền' },
          { id: 'hourly', label: '⏱️ Biểu Đồ Giờ Cao Điểm' },
          { id: 'ledger', label: '🧾 Sổ Quỹ Thu - Chi Tại Quầy' },
        ].map(tab => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                border: 'none', background: 'transparent', padding: '8px 16px',
                fontSize: 13, fontWeight: isActive ? 700 : 500,
                color: isActive ? '#00a884' : '#64748b',
                borderBottom: isActive ? '2.5px solid #00a884' : '2.5px solid transparent',
                marginBottom: -2, cursor: 'pointer', transition: 'all 0.12s',
              }}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {activeTab === 'pnl' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1.2fr', gap: 14 }}>
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#111827', marginBottom: 12 }}>
              Hạch toán Kết quả Kinh doanh (P&L Statement)
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0' }}>
                <span style={{ fontWeight: 600 }}>1. Doanh thu gộp (Gross Sales)</span>
                <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>{fmt(pnl.grossRev)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0 4px 16px', color: '#64748b', fontSize: 12 }}>
                <span>(-) Giảm giá & Voucher khuyến mãi</span>
                <span style={{ color: '#dc2626' }}>-{fmt(pnl.discountVoucher)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0 4px 16px', color: '#64748b', fontSize: 12 }}>
                <span>(-) Chiết khấu hoa hồng sàn App (Shopee/Grab)</span>
                <span style={{ color: '#dc2626' }}>-{fmt(pnl.appCommission)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#f0fdf9', borderRadius: 6, fontWeight: 700, color: '#047857' }}>
                <span>(=) Doanh thu thuần (Net Sales)</span>
                <span style={{ fontFamily: 'monospace' }}>{fmt(pnl.netRev)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0', marginTop: 4 }}>
                <span style={{ fontWeight: 600 }}>2. Giá vốn hàng bán (COGS - Nguyên vật liệu & Bao bì)</span>
                <span style={{ fontWeight: 700, color: '#b91c1c', fontFamily: 'monospace' }}>-{fmt(pnl.cogs)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 10px', background: '#f8fafc', borderRadius: 6, fontWeight: 700, color: '#0284c7' }}>
                <span>(=) Lợi nhuận gộp (Gross Profit)</span>
                <span style={{ fontFamily: 'monospace' }}>{fmt(pnl.grossProfit)} ({pnl.grossMargin}%)</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e2e8f0', marginTop: 4 }}>
                <span style={{ fontWeight: 600 }}>3. Chi phí hoạt động (Operating Expenses)</span>
                <span style={{ fontWeight: 700, color: '#b91c1c', fontFamily: 'monospace' }}>-{fmt(pnl.labor + pnl.opex)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0 4px 16px', color: '#64748b', fontSize: 12 }}>
                <span>(-) Chi phí nhân sự (Lương ca, thưởng, phụ cấp)</span>
                <span style={{ color: '#1d4ed8' }}>-{fmt(pnl.labor)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0 4px 16px', color: '#64748b', fontSize: 12 }}>
                <span>(-) Chi phí mặt bằng, điện nước, internet, rác (OPEX)</span>
                <span style={{ color: '#b45309' }}>-{fmt(pnl.opex)}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 14px', background: 'linear-gradient(135deg, #00a884, #059669)', borderRadius: 8, fontWeight: 800, color: '#fff', fontSize: 14, marginTop: 8 }}>
                <span>(=) LỢI NHUẬN RÒNG THỰC TẾ (NET PROFIT)</span>
                <span style={{ fontSize: 16, fontFamily: 'monospace' }}>{fmt(pnl.netProfit)} ({pnl.netMargin}%)</span>
              </div>
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
                Biểu đồ diễn biến Doanh thu ({chartData.length} ngày)
              </div>
              <AdaptiveChart data={chartData} height={180} />
            </div>

            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 6, border: '1px solid #e2e8f0', marginTop: 12, fontSize: 12 }}>
              <div style={{ fontWeight: 600, color: '#334155', marginBottom: 4 }}>💡 Nhận xét từ hệ thống:</div>
              <div style={{ color: '#64748b', lineHeight: 1.4 }}>
                Tỷ suất lợi nhuận ròng đạt <strong>{pnl.netMargin}%</strong> nằm trong khung an toàn của ngành F&B (chuẩn 20%–28%). Chi phí nhân sự chiếm {((pnl.labor / pnl.netRev) * 100).toFixed(1)}% doanh thu thuần.
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'channels' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 14 }}>
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#111827', marginBottom: 12 }}>
              Đối Soát Cổng Thanh Toán & Dòng Tiền
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ padding: '10px 12px', background: '#f0fdf4', borderRadius: 6, border: '1px solid #bbf7d0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#047857' }}>💵 Tiền mặt tại két (52%)</div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>Nhân viên thu ngân nộp về sau mỗi ca</div>
                </div>
                <strong style={{ fontSize: 15, color: '#065f46', fontFamily: 'monospace' }}>{fmt(pnl.cash)}</strong>
              </div>

              <div style={{ padding: '10px 12px', background: '#eff6ff', borderRadius: 6, border: '1px solid #bfdbfe', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#1d4ed8' }}>🏦 Chuyển khoản QR / VietQR (38%)</div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>Chuyển thẳng vào tài khoản ngân hàng chuỗi</div>
                </div>
                <strong style={{ fontSize: 15, color: '#1e40af', fontFamily: 'monospace' }}>{fmt(pnl.bank)}</strong>
              </div>

              <div style={{ padding: '10px 12px', background: '#fffbeb', borderRadius: 6, border: '1px solid #fde68a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: '#b45309' }}>📱 Ví điện tử & Sàn App (10%)</div>
                  <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>ShopeePay, GrabPay, Momo đối soát theo tuần</div>
                </div>
                <strong style={{ fontSize: 15, color: '#92400e', fontFamily: 'monospace' }}>{fmt(pnl.eWallet)}</strong>
              </div>
            </div>
          </div>

          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px' }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#111827', marginBottom: 12 }}>
              Cơ Cấu Kênh Bán Hàng
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {channelMix.map(ch => (
                <div key={ch.label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 4 }}>
                    <span style={{ color: '#334155', fontWeight: 600 }}>{ch.label}</span>
                    <span style={{ fontWeight: 700, color: '#0f172a' }}>{fmt(ch.rev)} ({ch.pct}%)</span>
                  </div>
                  <div style={{ width: '100%', height: 8, background: '#f1f5f9', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{ width: `${ch.pct}%`, height: '100%', background: ch.color }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'hourly' && (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '18px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Phân Bố Lưu Lượng Khách Theo Khung Giờ (07h – 22h)</div>
              <div style={{ fontSize: 12, color: '#6b7280' }}>Căn cứ điều phối định biên ca làm và số lượng nhân sự pha chế</div>
            </div>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#00a884' }}>Khung vàng: 09h–10h & 19h–21h</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 160, paddingBottom: 10, borderBottom: '1px solid #e2e8f0' }}>
            {hourlyHeatmap.map(h => {
              const barH = Math.round((h.orders / maxHourlyOrders) * 125)
              const isPeak = h.orders >= 50

              return (
                <div key={h.hour} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <span style={{ fontSize: 9.5, color: isPeak ? '#00a884' : '#94a3b8', fontWeight: isPeak ? 700 : 500 }}>
                    {h.orders}
                  </span>
                  <div
                    style={{
                      width: '100%', maxWidth: 28, height: barH,
                      background: isPeak ? '#00a884' : '#cbd5e1',
                      borderRadius: '3px 3px 0 0',
                      transition: 'all 0.15s',
                    }}
                    title={`${h.hour}: ${h.orders} đơn (~${fmt(h.rev)})`}
                  />
                  <span style={{ fontSize: 10, color: isPeak ? '#00a884' : '#64748b', fontWeight: isPeak ? 700 : 400 }}>
                    {h.hour}
                  </span>
                </div>
              )
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, fontSize: 12, color: '#64748b' }}>
            <span>⚡ Khung giờ cao điểm (màu xanh) cần tối thiểu 3 nhân sự trực quầy (2 Pha chế, 1 Thu ngân).</span>
            <span>Khung giờ trưa (11h–14h) vắng hơn, có thể bố trí nhân sự nghỉ ca xoay tua.</span>
          </div>
        </div>
      )}

      {activeTab === 'ledger' && (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ padding: '12px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
              Nhật Ký Các Khoản Chi Tiền Mặt Phát Sinh Tại Cửa Hàng
            </span>
            <button
              onClick={() => setShowExpenseModal(true)}
              style={{ background: '#dc2626', color: '#fff', border: 'none', padding: '5px 12px', borderRadius: 5, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              + Tạo phiếu chi mới
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>MÃ PHIẾU / NGÀY GIỜ</th>
                <th style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>CƠ SỞ</th>
                <th style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>KHOẢN MỤC CHI</th>
                <th style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>NGƯỜI LẬP</th>
                <th style={{ padding: '9px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>SỐ TIỀN</th>
                <th style={{ padding: '9px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>GHI CHÚ / GIẢI TRÌNH</th>
              </tr>
            </thead>
            <tbody>
              {ledgerData.map(row => (
                <tr key={row.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ fontWeight: 700, fontFamily: 'monospace', color: '#111827' }}>{row.id}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af' }}>{row.date} · {row.time}</div>
                  </td>
                  <td style={{ padding: '10px 14px', fontWeight: 500, color: '#334155' }}>{row.storeName}</td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{
                      fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                      background: row.type === 'OUT' ? '#fee2e2' : '#ecfdf5',
                      color: row.type === 'OUT' ? '#dc2626' : '#047857',
                    }}>
                      {row.type === 'OUT' ? 'Chi: ' : 'Thu: '}{row.category}
                    </span>
                  </td>
                  <td style={{ padding: '10px 14px', color: '#4b5563' }}>{row.creator}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, fontFamily: 'monospace', color: row.type === 'OUT' ? '#dc2626' : '#059669', fontSize: 13 }}>
                    {row.type === 'OUT' ? '-' : '+'}{fmt(row.amount)}
                  </td>
                  <td style={{ padding: '10px 14px', color: '#64748b' }}>{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showExpenseModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setShowExpenseModal(false)}
        >
          <div style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 460, padding: 20 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 15, color: '#111827' }}>Lập Phiếu Chi Tiền Mặt Tại Quầy</strong>
              <button onClick={() => setShowExpenseModal(false)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: '#9ca3af' }}>✕</button>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Cơ sở phát sinh chi</label>
                <input type="text" disabled value={displayScopeName} style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, background: '#f8fafc', border: '1px solid #d1d5db', borderRadius: 5 }} />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Khoản mục chi *</label>
                <select
                  value={expenseCat}
                  onChange={e => setExpenseCat(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 5, background: '#fff' }}
                >
                  <option value="Mua đá bi ngoài">Mua đá bi ngoài (máy đá hư/quá tải)</option>
                  <option value="Sửa chữa khẩn cấp">Sửa chữa vòi nước, máy móc quầy</option>
                  <option value="Tạp phẩm & Vệ sinh">Mua nước rửa chén, xà phòng, bao rác</option>
                  <option value="Giấy in bill & Văn phòng phẩm">Giấy in nhiệt K80, bút viết</option>
                  <option value="Khác">Khoản chi khác</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Số tiền chi (VNĐ) *</label>
                <input
                  type="number"
                  placeholder="Nhập số tiền..."
                  value={expenseAmount}
                  onChange={e => setExpenseAmount(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 5, fontWeight: 700 }}
                />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Lý do & Giải trình chi tiết</label>
                <input
                  type="text"
                  placeholder="Mô tả sự việc..."
                  value={expenseNote}
                  onChange={e => setExpenseNote(e.target.value)}
                  style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 5 }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button
                onClick={() => setShowExpenseModal(false)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 14px', borderRadius: 5, fontSize: 12, cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                onClick={handleAddExpense}
                style={{ border: 'none', background: '#dc2626', color: '#fff', padding: '6px 16px', borderRadius: 5, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
              >
                Xác nhận trừ tiền két
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}