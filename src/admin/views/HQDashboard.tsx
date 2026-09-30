import { useState, useMemo } from 'react'
import { stores, topProducts } from '../data/mockData'
import AdaptiveChart, { DataPoint } from '../components/AdaptiveChart'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }
function fmtM(n: number) { return (n / 1000000).toFixed(1) + 'tr' }

const branchPerf = [
  { id: 2, name: 'Cơ sở 1 – Q.1', manager: 'Trần Thị Mai', rev: 4270000, orders: 119, cashInTill: 1200000, bankTransfer: 2050000, appDelivery: 1020000, status: 'good' as const },
  { id: 3, name: 'Cơ sở 2 – P.Nhuận', manager: 'Đặng Thảo Vy', rev: 1850000, orders: 52, cashInTill: 500000, bankTransfer: 850000, appDelivery: 500000, status: 'warn' as const },
]

const channelMix = [
  { label: 'Tại quán (Dine-in)', pct: 45, rev: 83250000, color: '#00a884' },
  { label: 'Mang đi (Takeaway)', pct: 35, rev: 64750000, color: '#0284c7' },
  { label: 'Giao hàng App (Shopee/Grab)', pct: 20, rev: 37000000, color: '#f59e0b' },
]

const peakHours = [
  { hour: '07h', orders: 12 },
  { hour: '08h', orders: 38 },
  { hour: '09h', orders: 54 },
  { hour: '10h', orders: 46 },
  { hour: '11h', orders: 28 },
  { hour: '12h', orders: 22 },
  { hour: '13h', orders: 18 },
  { hour: '14h', orders: 24 },
  { hour: '15h', orders: 32 },
  { hour: '16h', orders: 26 },
  { hour: '17h', orders: 30 },
  { hour: '18h', orders: 42 },
  { hour: '19h', orders: 58 },
  { hour: '20h', orders: 62 },
  { hour: '21h', orders: 40 },
  { hour: '22h', orders: 16 },
]

type QuickDateType = 'today' | '7days' | 'month' | 'custom'

function generateRealisticData(startDateStr: string, endDateStr: string): DataPoint[] {
  const start = new Date(startDateStr)
  const end = new Date(endDateStr)
  const diffTime = Math.abs(end.getTime() - start.getTime())
  const diffDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1)

  const result: DataPoint[] = []

  for (let i = 0; i < diffDays; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const dayOfWeek = d.getDay()
    const weekendMultiplier = (dayOfWeek === 0 || dayOfWeek === 6) ? 1.45 : 1.0
    const wave = Math.sin((i / diffDays) * Math.PI * 4) * 450000

    const day = String(d.getDate()).padStart(2, '0')
    const month = String(d.getMonth() + 1).padStart(2, '0')

    const baseCN01 = Math.round((3600000 + wave + ((i * 123) % 650000)) * weekendMultiplier)
    const baseCN02 = Math.round((1600000 + (wave * 0.45) + ((i * 79) % 350000)) * weekendMultiplier)

    result.push({
      date: `${d.getFullYear()}-${month}-${day}`,
      label: `${day}/${month}`,
      cn01: baseCN01,
      cn02: baseCN02,
    })
  }

  return result
}

interface Props {
  onNav: (id: string) => void
  onSelectStore?: (storeId: number) => void
}

export default function HQDashboard({ onNav, onSelectStore }: Props) {
  const [quickDate, setQuickDate] = useState<QuickDateType>('month')
  const [startDate, setStartDate] = useState<string>('2026-08-01')
  const [endDate, setEndDate] = useState<string>('2026-09-03')
  const [showAllProducts, setShowAllProducts] = useState(false)

  const handleQuickDate = (type: 'today' | '7days' | 'month') => {
    setQuickDate(type)
    const todayStr = '2026-09-03'
    if (type === 'today') {
      setStartDate(todayStr)
      setEndDate(todayStr)
    } else if (type === '7days') {
      setStartDate('2026-08-28')
      setEndDate(todayStr)
    } else if (type === 'month') {
      setStartDate('2026-08-01')
      setEndDate(todayStr)
    }
  }

  const dynamicChartData = useMemo(() => {
    return generateRealisticData(startDate, endDate)
  }, [startDate, endDate])

  const metrics = useMemo(() => {
    const isToday = quickDate === 'today'
    const is7d = quickDate === '7days'

    const totalRev = isToday ? 6120000 : is7d ? 41800000 : 185000000
    const totalOrders = isToday ? 171 : is7d ? 1180 : 4950
    const laborCost = isToday ? 1450000 : is7d ? 9800000 : 42500000
    const opexCost = isToday ? 1120000 : is7d ? 7840000 : 35000000
    const cogsCost = Math.round(totalRev * 0.32)
    const netProfit = totalRev - cogsCost - laborCost - opexCost
    const netMargin = ((netProfit / totalRev) * 100).toFixed(1)

    const cashAmount = Math.round(totalRev * 0.52)
    const bankAmount = Math.round(totalRev * 0.38)
    const eWalletAmount = totalRev - cashAmount - bankAmount

    return { totalRev, totalOrders, laborCost, opexCost, cogsCost, netProfit, netMargin, cashAmount, bankAmount, eWalletAmount }
  }, [quickDate])

  const maxPeak = Math.max(...peakHours.map(p => p.orders))

  return (
    <div style={{ padding: '16px 24px', color: '#1f2937', width: '100%', boxSizing: 'border-box' }}>
      
      {/* 1. Header & Bộ lọc thời gian */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>📊</span>
            <h1 style={{ fontSize: 19, fontWeight: 700, color: '#111827', margin: 0 }}>Trung Tâm Điều Hành Toàn Chuỗi</h1>
            <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>
              🌐 HQ Realtime
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>
            Giám sát P&L tài chính, dòng tiền két và hiệu quả vận hành các điểm bán
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '4px 8px' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {[
              { id: 'today', label: 'Hôm nay' },
              { id: '7days', label: '7 ngày' },
              { id: 'month', label: 'Tháng này' },
            ].map(btn => {
              const isActive = quickDate === btn.id
              return (
                <button
                  key={btn.id}
                  onClick={() => handleQuickDate(btn.id as any)}
                  style={{
                    padding: '4px 10px', fontSize: 12, fontWeight: isActive ? 600 : 500, borderRadius: 5,
                    border: `1px solid ${isActive ? '#00a884' : '#e2e8f0'}`,
                    background: isActive ? '#00a884' : '#f8fafc',
                    color: isActive ? '#fff' : '#4b5563',
                    cursor: 'pointer'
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
              onChange={e => { setStartDate(e.target.value); setQuickDate('custom') }}
              style={{ border: '1px solid #d1d5db', borderRadius: 4, padding: '3px 6px', fontSize: 11.5 }}
            />
            <span style={{ color: '#9ca3af' }}>–</span>
            <input
              type="date"
              value={endDate}
              onChange={e => { setEndDate(e.target.value); setQuickDate('custom') }}
              style={{ border: '1px solid #d1d5db', borderRadius: 4, padding: '3px 6px', fontSize: 11.5 }}
            />
          </div>
        </div>
      </div>

      {/* =========================================================================
          2. BỐ CỤC LƯỚI PHÂN CẤP: Ô 1 ROWSPAN 2 | CỘT 2 & CỘT 3 CHỨA 2 Ô ROWSPAN 1
      ========================================================================= */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1.3fr 1.1fr 1.1fr',
        gridTemplateRows: 'auto auto',
        gap: 12,
        marginBottom: 16
      }}>
        
        {/* CỘT 1 (ROWSPAN 2): LỢI NHUẬN RÒNG [TO] & CHI PHÍ BÓC TÁCH */}
        <div
          onClick={() => onNav('revenue')}
          style={{
            gridRow: 'span 2',
            background: '#ffffff',
            border: '1.5px solid #a7f3d0',
            borderRadius: 8,
            padding: '16px 18px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
          }}
          title="Bấm để xem Báo cáo Tài chính P&L chi tiết"
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>
                ★ LỢI NHUẬN RÒNG (NET PROFIT)
              </span>
              <span style={{ fontSize: 11, background: '#d1fae5', color: '#065f46', fontWeight: 700, padding: '2px 8px', borderRadius: 6 }}>
                Tỷ suất: {metrics.netMargin}%
              </span>
            </div>
            
            {/* SỐ TO NHẤT */}
            <div style={{ fontSize: 28, fontWeight: 900, color: '#059669', margin: '8px 0 4px', letterSpacing: '-0.02em' }}>
              {fmt(metrics.netProfit)}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>Đã khấu trừ toàn bộ COGS, Lương nhân sự & Mặt bằng</div>
          </div>

          {/* 3 DÒNG BÓC TÁCH CHI PHÍ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, background: '#f8fafc', padding: '6px 10px', borderRadius: 5 }}>
              <span style={{ color: '#475569' }}>(-) Giá vốn nguyên liệu (COGS):</span>
              <strong style={{ color: '#1e293b', fontFamily: 'monospace' }}>{fmt(metrics.cogsCost)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, background: '#eff6ff', padding: '6px 10px', borderRadius: 5 }}>
              <span style={{ color: '#1d4ed8' }}>(-) Lương nhân sự (Labor):</span>
              <strong style={{ color: '#1e40af', fontFamily: 'monospace' }}>{fmt(metrics.laborCost)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, background: '#fffbeb', padding: '6px 10px', borderRadius: 5 }}>
              <span style={{ color: '#b45309' }}>(-) Chi phí mặt bằng & OPEX:</span>
              <strong style={{ color: '#92400e', fontFamily: 'monospace' }}>{fmt(metrics.opexCost)}</strong>
            </div>
          </div>
        </div>

        {/* CỘT 2 - Ô TRÊN (ROWSPAN 1): DOANH THU THỰC NHẬN [TO] */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              DOANH THU THỰC NHẬN
            </span>
            <span style={{ fontSize: 10.5, background: '#f1f5f9', color: '#475569', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
              Toàn chuỗi
            </span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#00a884', margin: '4px 0 2px' }}>
            {fmt(metrics.totalRev)}
          </div>
          <div style={{ fontSize: 11, color: '#9ca3af' }}>Đã trừ khuyến mãi, chiết khấu và hoàn hủy</div>
        </div>

        {/* CỘT 3 - Ô TRÊN (ROWSPAN 1): TIỀN MẶT KÉT TẠI QUÁN [TO] */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              TIỀN MẶT TRONG KÉT
            </span>
            <span style={{ fontSize: 10.5, background: '#ecfdf5', color: '#047857', padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
              2 ca đang mở
            </span>
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#111827', margin: '4px 0 2px' }}>
            1.700.000₫
          </div>
          <div style={{ fontSize: 11, color: '#9ca3af' }}>CS1: 1.200.000₫ · CS2: 500.000₫</div>
        </div>

        {/* CỘT 2 - Ô DƯỚI (ROWSPAN 1): SỐ ĐƠN HÀNG BÁN RA */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Hóa đơn bán ra</span>
            <span style={{ fontSize: 11.5, color: '#00a884', fontWeight: 600 }}>TB: {fmt(Math.round(metrics.totalRev / metrics.totalOrders))}</span>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: '3px 0 1px' }}>
            {metrics.totalOrders.toLocaleString('vi-VN')} đơn
          </div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Tăng 12.4% so với kỳ trước</div>
        </div>

        {/* CỘT 3 - Ô DƯỚI (ROWSPAN 1): CẢNH BÁO RỦI RO HQ */}
        <div
          onClick={() => onNav('chain-alerts')}
          style={{
            background: '#ffffff',
            border: '1.5px solid #fecaca',
            borderRadius: 8,
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
          }}
          title="Bấm để xem danh sách cảnh báo chi tiết"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Cảnh báo rủi ro HQ</span>
            <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>Chi tiết →</span>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: '#dc2626', margin: '3px 0 1px' }}>
            2 cảnh báo cần xử lý
          </div>
          <div style={{ fontSize: 11, color: '#b91c1c' }}>1 ca lệch két (-50k) · 1 nguyên liệu cận date</div>
        </div>

      </div>

      {/* =========================================================================
          3. KHỐI BIỂU ĐỒ: BÊN TRÁI LÀ THỜI GIAN, BÊN PHẢI ĐẶT SƠ ĐỒ TRÒN DÒNG TIỀN
      ========================================================================= */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.25fr', gap: 14, marginBottom: 16 }}>
        
        {/* Biểu đồ doanh thu theo thời gian (Cột / Miền) */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
              Doanh thu theo thời gian ({dynamicChartData.length} ngày)
            </span>
            <button
              onClick={() => onNav('revenue')}
              style={{ background: 'none', border: 'none', color: '#00a884', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              Báo cáo P&L đầy đủ →
            </button>
          </div>

          <AdaptiveChart data={dynamicChartData} height={175} />
        </div>

        {/* SƠ ĐỒ TRÒN DÒNG TIỀN ĐẶT NGAY BÊN CẠNH (BÊN PHẢI) BIỂU ĐỒ CỘT/MIỀN */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e5e7eb',
          borderRadius: 8,
          padding: '16px 18px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
              Cơ cấu phương thức dòng tiền
            </span>
            <span style={{ fontSize: 11, color: '#00a884', fontWeight: 600 }}>Đối soát két</span>
          </div>

          {/* VÙNG BIỂU ĐỒ DONUT SVG VÀ SỐ LIỆU */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, margin: '8px 0' }}>
            {/* SVG DONUT CHART LỚN HƠN, RÕ RÀNG */}
            <div style={{ width: 88, height: 88, position: 'relative', flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: '100%', height: '100%', transform: 'rotate(-90deg)' }}>
                <circle cx="18" cy="18" r="14" fill="none" stroke="#f59e0b" strokeWidth="4.5" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#6366f1" strokeWidth="4.5"
                  strokeDasharray="33.4 88" strokeDashoffset="0" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#00a884" strokeWidth="4.5"
                  strokeDasharray="45.7 88" strokeDashoffset="-33.4" />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 10, color: '#64748b' }}>TM</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: '#00a884', lineHeight: 1 }}>52%</span>
              </div>
            </div>

            {/* DANH SÁCH CÁC KÊNH DÒNG TIỀN */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#00a884' }} /> Tiền mặt (Cash):
                  </span>
                  <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{fmtM(metrics.cashAmount)}</strong>
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', paddingLeft: 12 }}>52% dòng tiền két</div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366f1' }} /> Chuyển khoản QR:
                  </span>
                  <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{fmtM(metrics.bankAmount)}</strong>
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', paddingLeft: 12 }}>38% về tài khoản công ty</div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#f59e0b' }} /> Ví điện tử / App:
                  </span>
                  <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{fmtM(metrics.eWalletAmount)}</strong>
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', paddingLeft: 12 }}>10% sàn tạm giữ</div>
              </div>
            </div>
          </div>

          <div style={{ fontSize: 11, color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
            Tỷ trọng tiền mặt cao; yêu cầu đối chiếu biên bản bàn giao két mỗi ca.
          </div>
        </div>

      </div>

      {/* 4. HÀNG ĐỐI SOÁT GIỜ VÀNG & BẢNG HIỆU SUẤT CÁC CHI NHÁNH */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: 14, marginBottom: 16 }}>
        
        {/* Phân bố đơn hàng theo khung giờ */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>Khung giờ cao điểm</span>
              <span style={{ fontSize: 11, color: '#00a884', fontWeight: 600 }}>Đỉnh: 20h (62 đơn)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 110 }}>
              {peakHours.map(p => {
                const isPeak = p.orders >= 50
                const barH = Math.round((p.orders / maxPeak) * 85)
                return (
                  <div key={p.hour} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <div
                      style={{
                        width: '100%',
                        height: barH,
                        background: isPeak ? '#00a884' : '#cbd5e1',
                        borderRadius: '2px 2px 0 0'
                      }}
                      title={`${p.hour}: ${p.orders} đơn`}
                    />
                    <span style={{ fontSize: 8.5, color: isPeak ? '#00a884' : '#94a3b8', fontWeight: isPeak ? 700 : 400 }}>
                      {p.hour}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
          <div style={{ fontSize: 11, color: '#6b7280', borderTop: '1px solid #f3f4f6', paddingTop: 8, marginTop: 8 }}>
            Giờ vàng tập trung vào <strong>08h–10h</strong> và <strong>19h–21h</strong>. Cần bố trí tối thiểu 3 Barista vào 2 khung giờ này.
          </div>
        </div>

        {/* Bảng hiệu suất chi nhánh */}
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
          <div style={{ padding: '12px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>
              Giám sát vận hành các chi nhánh trong kỳ
            </span>
            <button
              onClick={() => onNav('stores')}
              style={{ background: 'none', border: 'none', color: '#00a884', fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
            >
              Quản lý chi nhánh →
            </button>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
            <thead>
              <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ padding: '8px 14px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>CƠ SỞ</th>
                <th style={{ padding: '8px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>DOANH THU</th>
                <th style={{ padding: '8px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐƠN</th>
                <th style={{ padding: '8px 14px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TIỀN KÉT</th>
                <th style={{ padding: '8px 14px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TRẠNG THÁI</th>
                <th style={{ padding: '8px 14px', textAlign: 'right', width: 110 }}></th>
              </tr>
            </thead>
            <tbody>
              {branchPerf.map(b => (
                <tr key={b.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '10px 14px' }}>
                    <strong style={{ color: '#111827' }}>{b.name}</strong>
                    <div style={{ fontSize: 10.5, color: '#9ca3af' }}>QL: {b.manager}</div>
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontWeight: 700, color: '#00a884', fontFamily: 'monospace' }}>
                    {fmt(b.rev)}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', color: '#4b5563' }}>{b.orders}</td>
                  <td style={{ padding: '10px 14px', textAlign: 'right', fontFamily: 'monospace', color: '#111827' }}>
                    {fmt(b.cashInTill)}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'center' }}>
                    {b.status === 'good' ? (
                      <span style={{ background: '#ecfdf5', color: '#047857', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                        ✓ Bình thường
                      </span>
                    ) : (
                      <span style={{ background: '#fffbeb', color: '#b45309', padding: '2px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600, border: '1px solid #fde68a' }}>
                        ⚠ Lệch két
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                    <button
                      onClick={() => {
                        if (onSelectStore) {
                          onSelectStore(b.id)
                        } else {
                          onNav('invoices')
                        }
                      }}
                      style={{
                        background: '#fff', border: '1px solid #d1d5db', color: '#111827',
                        padding: '4px 10px', borderRadius: 5, fontSize: 11.5, fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      Xem cơ sở →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5. HÀNG 3 WIDGET: TOP MÓN BÁN CHẠY & SỨC KHỎE KHO TỔNG */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 18px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>Top 5 món bán chạy toàn chuỗi</span>
            <button
              onClick={() => setShowAllProducts(true)}
              style={{ background: 'none', border: 'none', color: '#00a884', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}
            >
              Xem tất cả →
            </button>
          </div>
          {topProducts.slice(0, 5).map((p, i) => (
            <div key={p.name} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                <span style={{ color: '#111827', fontWeight: 500 }}>
                  <span style={{ color: '#9ca3af', marginRight: 6 }}>#{i + 1}</span>
                  {p.name}
                </span>
                <span style={{ color: '#6b7280' }}>{p.sold} ly</span>
              </div>
              <div style={{ width: '100%', height: 4, background: '#f3f4f6', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${(p.sold / topProducts[0].sold) * 100}%`, height: '100%', background: i === 0 ? '#00a884' : '#a7f3d0' }} />
              </div>
            </div>
          ))}
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '16px 18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: '#111827' }}>Sức khỏe Kho Tổng Trung Tâm</span>
              <button
                onClick={() => onNav('warehouse')}
                style={{ background: 'none', border: 'none', color: '#00a884', fontSize: 12, cursor: 'pointer', fontWeight: 600 }}
              >
                Vào kho →
              </button>
            </div>
            {[
              { label: 'Tổng giá trị lưu kho', value: '18.240.000₫', color: '#00a884' },
              { label: 'Lô hàng cận date (< 15 ngày)', value: '3 lô hàng', color: '#d97706' },
              { label: 'Yêu cầu cấp hàng từ cơ sở', value: '2 đề xuất mới', color: '#2563eb' },
            ].map((item, idx) => (
              <div key={idx} style={{ padding: '8px 0', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: '#6b7280' }}>{item.label}</span>
                <strong style={{ fontSize: 13.5, color: item.color }}>{item.value}</strong>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button
              onClick={() => onNav('import')}
              style={{ flex: 1, padding: '7px 0', background: '#f8fafc', border: '1px solid #d1d5db', borderRadius: 5, fontSize: 12, color: '#374151', cursor: 'pointer', fontWeight: 600 }}
            >
              + Nhập hàng NCC
            </button>
            <button
              onClick={() => onNav('inventory')}
              style={{ flex: 1, padding: '7px 0', background: '#f0fdf9', border: '1px solid #a7f3d0', borderRadius: 5, fontSize: 12, color: '#047857', cursor: 'pointer', fontWeight: 600 }}
            >
              Kiểm kê kho
            </button>
          </div>
        </div>
      </div>

      {/* Modal Bảng xếp hạng đồ uống */}
      {showAllProducts && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0, 0, 0, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setShowAllProducts(false)}
        >
          <div style={{ background: '#fff', borderRadius: 8, width: '100%', maxWidth: 520, padding: 20 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 15, color: '#111827' }}>Xếp hạng doanh số món toàn chuỗi</strong>
              <button onClick={() => setShowAllProducts(false)} style={{ border: 'none', background: 'none', fontSize: 18, cursor: 'pointer', color: '#9ca3af' }}>✕</button>
            </div>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <th style={{ textAlign: 'left', padding: '6px 0', color: '#6b7280' }}>Tên món</th>
                  <th style={{ textAlign: 'right', padding: '6px 0', color: '#6b7280' }}>Số lượng</th>
                  <th style={{ textAlign: 'right', padding: '6px 0', color: '#6b7280' }}>Doanh thu</th>
                </tr>
              </thead>
              <tbody>
                {topProducts.map((p, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #f9fafb' }}>
                    <td style={{ padding: '8px 0', fontWeight: 500 }}>#{idx + 1} {p.name}</td>
                    <td style={{ padding: '8px 0', textAlign: 'right' }}>{p.sold} ly</td>
                    <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700, color: '#00a884' }}>{fmt(p.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}