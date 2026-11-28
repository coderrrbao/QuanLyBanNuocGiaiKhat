import { useState, useMemo, useEffect } from 'react'
import AdaptiveChart, { DataPoint } from '../components/AdaptiveChart'
import {
  branch,
  employee,
  invoice,
  inventory,
  inventoryTickets,
  operatingExpense,
  workShift,
  type AdminInvoiceRecord,
  type EmployeeRecord,
  type InventoryStockRecord,
  type OperatingExpenseRecord,
  type WorkShiftRecord,
  type TopProductRecord,
} from '../lib/api'
import type { Store } from '../data/mockData'
import { estimateHourlyPayroll, shiftsExceeding12Hours } from '../lib/payroll-estimate'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }
function fmtM(n: number) { return (n / 1000000).toFixed(1) + 'tr' }
function fmtCashInTill(n: number) {
  if (Math.abs(n) < 1000000000) return fmt(n)
  return `${(n / 1000000000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} tỷ ₫`
}

type QuickDateType = 'today' | '7days' | 'month' | 'custom'

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function isStaffCost(expense: OperatingExpenseRecord) {
  return /lương|salary|nhân sự|thưởng|phụ cấp/i.test(`${expense.title} ${expense.expenseCategory}`)
}

interface Props {
  onNav: (id: string) => void
  onSelectStore?: (storeId: number) => void
}

export default function HQDashboard({ onNav, onSelectStore }: Props) {
  const today = localDate(new Date())
  const [quickDate, setQuickDate] = useState<QuickDateType>('today')
  const [startDate, setStartDate] = useState<string>(today)
  const [endDate, setEndDate] = useState<string>(today)
  const [showAllProducts, setShowAllProducts] = useState(false)
  const [branches, setBranches] = useState<Store[]>([])
  const [employeeRows, setEmployeeRows] = useState<EmployeeRecord[]>([])
  const [invoiceRows, setInvoiceRows] = useState<AdminInvoiceRecord[]>([])
  const [shiftRows, setShiftRows] = useState<WorkShiftRecord[]>([])
  const [stockRows, setStockRows] = useState<InventoryStockRecord[]>([])
  const [expenseRows, setExpenseRows] = useState<OperatingExpenseRecord[]>([])
  const [purchaseTotal, setPurchaseTotal] = useState(0)
  const [topProductRows, setTopProductRows] = useState<TopProductRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setDashboardError('')
    const load = async () => {
      try {
        const [branchResult, employees, invoices, shifts, expenses, imports, topProducts] = await Promise.all([
          branch.findAll({ page: 1, limit: 1000 }),
          employee.findAll(),
          invoice.findAll(),
          workShift.findAll({ fromDate: startDate, toDate: endDate }),
          operatingExpense.findAll({ fromDate: startDate, toDate: endDate, approvalStatus: 'APPROVED' }),
          inventoryTickets.findImportTickets(),
          invoice.findTopProducts({ fromDate: startDate, toDate: endDate }),
        ])
        const activeBranches = branchResult.data.filter(item => item.status === 'active')
        const stocks = await Promise.all(activeBranches.map(item => inventory.findStock(item.id)))
        const periodInvoices = invoices.filter(item => {
          const date = item.createdAt.slice(0, 10)
          return date >= startDate && date <= endDate
        })
        const periodImports = imports.filter(item => {
          const date = item.importTime.slice(0, 10)
          return !item.isOpeningStock
            && item.processingStatus === 'completed'
            && date >= startDate
            && date <= endDate
        })
        if (!active) return
        setBranches(branchResult.data)
        setEmployeeRows(employees)
        setInvoiceRows(periodInvoices)
        setShiftRows(shifts)
        setExpenseRows(expenses.filter(item => !item.deletedAt))
        setPurchaseTotal(periodImports.reduce((sum, item) => sum + Number(item.totalAmount), 0))
        setTopProductRows(topProducts)
        setStockRows(stocks.flat())
      } catch (cause) {
        if (active) setDashboardError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu dashboard.')
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [startDate, endDate])

  const handleQuickDate = (type: 'today' | '7days' | 'month') => {
    setQuickDate(type)
    const todayStr = localDate(new Date())
    if (type === 'today') {
      setStartDate(todayStr)
      setEndDate(todayStr)
    } else if (type === '7days') {
      const start = new Date()
      start.setDate(start.getDate() - 6)
      setStartDate(localDate(start))
      setEndDate(todayStr)
    } else if (type === 'month') {
      const start = new Date()
      start.setDate(1)
      setStartDate(localDate(start))
      setEndDate(todayStr)
    }
  }

  const paidInvoices = invoiceRows.filter(item => item.processingStatus.toLowerCase() === 'paid')
  const dynamicChartData = useMemo(() => {
    const start = new Date(`${startDate}T00:00:00`)
    const end = new Date(`${endDate}T00:00:00`)
    const activeBranches = branches.filter(item => item.type === 'retail' && item.status === 'active').slice(0, 2)
    const result: DataPoint[] = []
    for (const date = new Date(start); date <= end && result.length < 62; date.setDate(date.getDate() + 1)) {
      const day = localDate(date)
      const values = activeBranches.map(branchItem => paidInvoices
        .filter(row => row.branchId === branchItem.id && row.createdAt.slice(0, 10) === day)
        .reduce((sum, row) => sum + Number(row.finalAmount), 0))
      result.push({
        date: day,
        label: `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`,
        cn01: values[0] ?? 0,
        cn02: values[1] ?? 0,
      })
    }
    return result
  }, [startDate, endDate, branches, paidInvoices])

  const metrics = useMemo(() => {
    const totalRev = paidInvoices.reduce((sum, item) => sum + Number(item.finalAmount), 0)
    const payrollEstimate = estimateHourlyPayroll(shiftRows, employeeRows)
    const longShiftCount = shiftsExceeding12Hours(shiftRows).length
    const laborCost = payrollEstimate.amount
    const opexCost = expenseRows.filter(item =>
      !isStaffCost(item) && item.expenseCategory !== 'ownerWithdrawal',
    ).reduce((sum, item) => sum + Number(item.amount), 0)
    const totalOrders = paidInvoices.length
    const cashAmount = paidInvoices
      .filter(item => item.paymentMethod === 'CASH')
      .reduce((sum, item) => sum + Number(item.finalAmount), 0)
    const bankAmount = paidInvoices
      .filter(item => item.paymentMethod === 'bankTransfer')
      .reduce((sum, item) => sum + Number(item.finalAmount), 0)
    const classifiedPaymentTotal = cashAmount + bankAmount
    const openShifts = shiftRows.filter(item => item.shiftStatus === 'open')
    const cashInTill = openShifts.reduce((sum, item) => sum + Number(item.expectedCash), 0)
    const lowStock = stockRows.filter(item => Number(item.remainingQuantity) < Number(item.minThreshold)).length
    const expiringStock = stockRows.filter(item => item.expiringSoonBatchCount > 0)
      .reduce((sum, item) => sum + item.expiringSoonBatchCount, 0)
    const pendingDifferences = shiftRows.filter(item => item.differenceStatus === 'PENDING').length
    const alerts = lowStock + expiringStock + pendingDifferences
    const totalCosts = purchaseTotal + laborCost + opexCost
    return {
      totalRev, totalOrders, laborCost, longShiftCount,
      unconfiguredWageShifts: payrollEstimate.unconfiguredShiftCount,
      opexCost, purchaseTotal, totalCosts,
      cashAmount, bankAmount, classifiedPaymentTotal, cashInTill, openShifts,
      lowStock, expiringStock, pendingDifferences, alerts,
    }
  }, [paidInvoices, employeeRows, expenseRows, shiftRows, stockRows, purchaseTotal])

  const branchPerf = branches.filter(item => item.type === 'retail' && item.status === 'active').map(item => {
    const branchInvoices = paidInvoices.filter(row => row.branchId === item.id)
    const branchShifts = shiftRows.filter(row => row.branchId === item.id)
    const branchStock = stockRows.filter(row => row.branchId === item.id)
    const rev = branchInvoices.reduce((sum, row) => sum + Number(row.finalAmount), 0)
    const cashInTill = branchShifts.filter(row => row.shiftStatus === 'open')
      .reduce((sum, row) => sum + Number(row.expectedCash), 0)
    const status = branchShifts.some(row => row.differenceStatus === 'PENDING')
      || branchStock.some(row => Number(row.remainingQuantity) < Number(row.minThreshold))
      ? 'warn' as const
      : 'good' as const
    return { id: item.id, name: item.name, manager: item.code, rev, orders: branchInvoices.length, cashInTill, status }
  })

  const centralBranches = branches.filter(item => item.type === 'warehouse')
  const centralStock = stockRows.filter(item => centralBranches.some(branchItem => branchItem.id === item.branchId))
  const centralInventoryValue = centralStock.reduce((sum, item) => sum + Number(item.inventoryValue), 0)
  const centralExpiringCount = centralStock.reduce((sum, item) => sum + item.expiringSoonBatchCount, 0)
  const centralLowStockCount = centralStock.filter(item => Number(item.remainingQuantity) < Number(item.minThreshold)).length
  const cashPercent = metrics.classifiedPaymentTotal > 0 ? Math.round(metrics.cashAmount / metrics.classifiedPaymentTotal * 100) : 0
  const bankPercent = metrics.classifiedPaymentTotal > 0 ? Math.round(metrics.bankAmount / metrics.classifiedPaymentTotal * 100) : 0
  const topProductMaxSold = Math.max(1, ...topProductRows.map(item => item.sold))

  return (
    <div className="hq-dashboard" style={{ padding: '16px 24px', color: '#1f2937', width: '100%', boxSizing: 'border-box' }}>
      
      {/* 1. Header & Bộ lọc thời gian */}
      <div className="hq-dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 22 }}>📊</span>
            <h1 style={{ fontSize: 19, fontWeight: 700, color: '#111827', margin: 0 }}>Trung Tâm Điều Hành Toàn Chuỗi</h1>
            <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 8px', borderRadius: 9999, fontSize: 11, fontWeight: 600 }}>
              🌐 Theo dõi theo ngưỡng
            </span>
          </div>
          <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>
            Theo dõi doanh thu, chi phí đã ghi nhận và hiệu quả vận hành các điểm bán
          </p>
        </div>

        <div className="hq-dashboard__filters" style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '4px 8px' }}>
          <div className="hq-dashboard__quick-dates" style={{ display: 'flex', gap: 4 }}>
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

          <div className="hq-dashboard__date-divider" style={{ width: 1, height: 18, background: '#e5e7eb' }} />

          <div className="hq-dashboard__date-range" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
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

      {dashboardError && (
        <div role="alert" style={{ marginBottom: 12, padding: '9px 12px', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 12 }}>
          {dashboardError}
        </div>
      )}
      {loading && <div role="status" style={{ marginBottom: 12, color: '#64748b', fontSize: 12 }}>Đang cập nhật số liệu dashboard...</div>}

      {/* =========================================================================
          2. BỐ CỤC LƯỚI PHÂN CẤP: Ô 1 ROWSPAN 2 | CỘT 2 & CỘT 3 CHỨA 2 Ô ROWSPAN 1
      ========================================================================= */}
      <div className="hq-dashboard__kpis" style={{
        display: 'grid',
        gridTemplateColumns: '1.3fr 1.1fr 1.1fr',
        gridTemplateRows: 'auto auto',
        gap: 12,
        marginBottom: 16
      }}>
        
        {/* CỘT 1 (ROWSPAN 2): TỔNG CHI PHÍ ĐÃ GHI NHẬN */}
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
          title="Bấm để xem báo cáo doanh thu và chi phí"
        >
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: '#047857', textTransform: 'uppercase' }}>
                TỔNG CHI PHÍ TRONG KỲ
              </span>
              <span style={{ fontSize: 11, background: '#f1f5f9', color: '#475569', fontWeight: 700, padding: '2px 8px', borderRadius: 6 }}>
                Theo kỳ chọn
              </span>
            </div>
            
            {/* SỐ TO NHẤT */}
            <div className="hq-dashboard__kpi-value" style={{ fontSize: 28, fontWeight: 900, color: '#b45309', margin: '8px 0 4px', letterSpacing: '-0.02em' }}>
              {fmt(metrics.totalCosts)}
            </div>
            <div style={{ fontSize: 12, color: '#64748b' }}>Phiếu mua hoàn tất, lương theo giờ và chi phí vận hành đã duyệt trong kỳ</div>
          </div>

          {/* 3 DÒNG BÓC TÁCH CHI PHÍ */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, borderTop: '1px solid #f1f5f9', paddingTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, background: '#f8fafc', padding: '6px 10px', borderRadius: 5 }}>
              <span style={{ color: '#475569' }}>Chi phí mua hàng:</span>
              <strong style={{ color: '#1e293b', fontFamily: 'monospace' }}>{fmt(metrics.purchaseTotal)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, background: '#eff6ff', padding: '6px 10px', borderRadius: 5 }}>
              <span style={{ color: '#1d4ed8' }}>Lương nhân viên theo giờ:</span>
              <strong style={{ color: '#1e40af', fontFamily: 'monospace' }}>{fmt(metrics.laborCost)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, background: '#fffbeb', padding: '6px 10px', borderRadius: 5 }}>
              <span style={{ color: '#b45309' }}>Chi phí vận hành:</span>
              <strong style={{ color: '#92400e', fontFamily: 'monospace' }}>{fmt(metrics.opexCost)}</strong>
            </div>
            {metrics.unconfiguredWageShifts > 0 && (
              <div role="status" style={{ fontSize: 11, color: '#92400e' }}>
                {metrics.unconfiguredWageShifts} ca chưa tính lương do chưa cấu hình lương/giờ.
              </div>
            )}
            {metrics.longShiftCount > 0 && (
              <div role="status" style={{ fontSize: 11, color: '#b45309' }}>
                {metrics.longShiftCount} ca vượt 12 giờ; báo cáo giữ giờ thực tế. Kiểm tra lại thời điểm đóng ca.
              </div>
            )}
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
          <div className="hq-dashboard__kpi-value" style={{ fontSize: 24, fontWeight: 900, color: '#00a884', margin: '4px 0 2px' }}>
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
            {metrics.openShifts.length} ca đang mở
            </span>
          </div>
          <div className="hq-dashboard__kpi-value" title={fmt(metrics.cashInTill)} style={{ fontSize: 24, fontWeight: 900, color: '#111827', margin: '4px 0 2px' }}>
            {fmtCashInTill(metrics.cashInTill)}
          </div>
          <div style={{ fontSize: 11, color: '#9ca3af' }}>Tổng két lý thuyết các ca đang mở</div>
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
            <span style={{ fontSize: 11.5, color: '#00a884', fontWeight: 600 }}>TB: {fmt(metrics.totalOrders ? Math.round(metrics.totalRev / metrics.totalOrders) : 0)}</span>
          </div>
          <div className="hq-dashboard__kpi-value" style={{ fontSize: 19, fontWeight: 800, color: '#0f172a', margin: '3px 0 1px' }}>
            {metrics.totalOrders.toLocaleString('vi-VN')} đơn
          </div>
          <div style={{ fontSize: 11, color: '#64748b' }}>Hóa đơn đã thanh toán trong kỳ</div>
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
            <span style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Cảnh báo cần theo dõi</span>
            <span style={{ fontSize: 11, color: '#dc2626', fontWeight: 600 }}>Chi tiết →</span>
          </div>
          <div style={{ fontSize: 19, fontWeight: 800, color: metrics.alerts > 0 ? '#dc2626' : '#059669', margin: '3px 0 1px' }}>
            {metrics.alerts} cảnh báo cần xử lý
          </div>
          <div style={{ fontSize: 11, color: '#b91c1c' }}>{metrics.pendingDifferences} ca lệch két · {metrics.lowStock} mặt hàng tồn thấp · {metrics.expiringStock} lô cận hạn</div>
        </div>

      </div>

      {/* =========================================================================
          3. KHỐI BIỂU ĐỒ: BÊN TRÁI LÀ THỜI GIAN, BÊN PHẢI ĐẶT SƠ ĐỒ TRÒN DÒNG TIỀN
      ========================================================================= */}
      <div className="hq-dashboard__analytics" style={{ display: 'grid', gridTemplateColumns: '2fr 1.25fr', gap: 14, marginBottom: 16 }}>
        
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
              Báo cáo doanh thu & chi phí →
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
                  strokeDasharray={`${bankPercent * 0.88} 88`} strokeDashoffset="0" />
                <circle cx="18" cy="18" r="14" fill="none" stroke="#00a884" strokeWidth="4.5"
                  strokeDasharray={`${cashPercent * 0.88} 88`} strokeDashoffset={`${-bankPercent * 0.88}`} />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 10, color: '#64748b' }}>TM</span>
                <span style={{ fontSize: 13, fontWeight: 800, color: '#00a884', lineHeight: 1 }}>{cashPercent}%</span>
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
                <div style={{ fontSize: 10.5, color: '#94a3b8', paddingLeft: 12 }}>{cashPercent}% doanh thu</div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                  <span style={{ color: '#475569', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#6366f1' }} /> Chuyển khoản (lịch sử):
                  </span>
                  <strong style={{ color: '#0f172a', fontFamily: 'monospace' }}>{fmtM(metrics.bankAmount)}</strong>
                </div>
                <div style={{ fontSize: 10.5, color: '#94a3b8', paddingLeft: 12 }}>{bankPercent}% doanh thu</div>
              </div>

            </div>
          </div>

          <div style={{ fontSize: 11, color: '#64748b', borderTop: '1px solid #f1f5f9', paddingTop: 8 }}>
            Tỷ trọng tính trên các hóa đơn có phương thức xác định; hóa đơn SPLIT chưa phân bổ theo từng kênh.
          </div>
        </div>

      </div>

      {/* 4. BA NHÓM CHI PHÍ CHÍNH & HIỆU SUẤT CÁC CHI NHÁNH */}
      <div className="hq-dashboard__operations" style={{ display: 'grid', gridTemplateColumns: '1.2fr 2fr', gap: 14, marginBottom: 16 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: '#111827', marginBottom: 10 }}>Nhóm chi phí trọng tâm</div>
          {[
            { label: 'Chi phí mua hàng', detail: 'Phiếu nhập kho & Nhà cung cấp', view: 'import', icon: '📦' },
            { label: 'Chi phí nhân viên', detail: 'Giờ làm × lương theo giờ', view: 'payroll', icon: '👥' },
            { label: 'Chi phí vận hành', detail: 'Điện, nước, thuê mặt bằng, bảo trì', view: 'operating-expenses', icon: '₫' },
          ].map(item => (
            <button
              key={item.view}
              onClick={() => onNav(item.view)}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 9, border: 'none', borderTop: '1px solid #f3f4f6', background: 'none', padding: '10px 0', cursor: 'pointer', textAlign: 'left' }}
            >
              <span style={{ fontSize: 16 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>
                <span style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#334155' }}>{item.label}</span>
                <span style={{ display: 'block', fontSize: 10.5, color: '#94a3b8', marginTop: 2 }}>{item.detail}</span>
              </span>
              <span style={{ color: '#00a884', fontSize: 12 }}>→</span>
            </button>
          ))}
        </div>

        {/* Bảng hiệu suất chi nhánh */}
        <div className="hq-dashboard__branch-table" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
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
                    <div style={{ fontSize: 10.5, color: '#9ca3af' }}>Mã cơ sở: {b.manager}</div>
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
      <div className="hq-dashboard__bottom" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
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
          {topProductRows.slice(0, 5).map((p, i) => (
            <div key={p.name} style={{ marginBottom: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
                <span style={{ color: '#111827', fontWeight: 500 }}>
                  <span style={{ color: '#9ca3af', marginRight: 6 }}>#{i + 1}</span>
                  {p.name}
                </span>
                <span style={{ color: '#6b7280' }}>{p.sold} ly · {fmt(Number(p.revenue))}</span>
              </div>
              <div style={{ width: '100%', height: 4, background: '#f3f4f6', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, Number(p.sold) / topProductMaxSold * 100)}%`, height: '100%', background: i === 0 ? '#00a884' : '#a7f3d0' }} />
              </div>
            </div>
          ))}
          {!topProductRows.length && <div style={{ padding: '20px 0', textAlign: 'center', color: '#94a3b8', fontSize: 12 }}>Chưa có sản phẩm bán trong kỳ này.</div>}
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
              { label: 'Tổng giá trị lưu kho', value: fmt(centralInventoryValue), color: '#00a884' },
              { label: 'Lô hàng cận date (< 15 ngày)', value: `${centralExpiringCount} lô hàng`, color: '#d97706' },
              { label: 'Mặt hàng dưới ngưỡng tối thiểu', value: `${centralLowStockCount} mặt hàng`, color: '#2563eb' },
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
                {topProductRows.map((p, idx) => (
                  <tr key={p.name} style={{ borderBottom: '1px solid #f9fafb' }}>
                    <td style={{ padding: '8px 0', fontWeight: 500 }}>#{idx + 1} {p.name}</td>
                    <td style={{ padding: '8px 0', textAlign: 'right' }}>{p.sold} ly</td>
                    <td style={{ padding: '8px 0', textAlign: 'right', fontWeight: 700, color: '#00a884' }}>{fmt(Number(p.revenue))}</td>
                  </tr>
                ))}
                {!topProductRows.length && (
                  <tr><td colSpan={3} style={{ padding: 16, textAlign: 'center', color: '#94a3b8' }}>Chưa có sản phẩm bán trong kỳ này.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  )
}