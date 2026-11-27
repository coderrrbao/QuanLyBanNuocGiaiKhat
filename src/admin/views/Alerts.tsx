import { useEffect, useMemo, useState } from 'react'
import {
  branch,
  counterInventory,
  inventory,
  inventoryTickets,
  user,
  workShift,
} from '../lib/api'
import type { Store } from '../data/mockData'

type AlertSeverity = 'critical' | 'warning' | 'info'
type AlertCategory = 'fraud' | 'inventory' | 'operation'
type SystemAlert = {
  id: string
  title: string
  message: string
  category: AlertCategory
  severity: AlertSeverity
  scopeType: 'warehouse' | 'store'
  branchId: number | null
  branchName: string
  timestamp: string
  isResolved: boolean
  logId?: number
  disposalTicketId?: number
  targetView?: string
  details?: {
    cashDiff?: number
    staffName?: string
    itemName?: string
    remainingQty?: number
    unit?: string
    expiryDate?: string
    wasteValue?: number
  }
}

const severityLabel: Record<AlertSeverity, string> = {
  critical: 'NGHIÊM TRỌNG',
  warning: 'CẢNH BÁO',
  info: 'THEO DÕI',
}

function fmt(value: number) {
  return `${value.toLocaleString('vi-VN')}₫`
}

function formatTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

function createAlert(
  input: Omit<SystemAlert, 'timestamp' | 'isResolved'> & {
    timestamp?: string
    isResolved?: boolean
  },
): SystemAlert {
  return {
    ...input,
    timestamp: input.timestamp ?? new Date().toISOString(),
    isResolved: input.isResolved ?? false,
  }
}

function isShiftOvertime(shift: Awaited<ReturnType<typeof workShift.findAll>>[number], branches: Store[]) {
  if (shift.shiftStatus !== 'open') return false
  const branchRecord = branches.find(item => item.id === shift.branchId)
  if (!branchRecord?.closeTime) {
    return Date.now() - new Date(shift.openTime).getTime() > 12 * 60 * 60 * 1000
  }
  const openedAt = new Date(shift.openTime)
  const now = new Date()
  if (openedAt.toDateString() !== now.toDateString()) return true
  const [hour, minute] = branchRecord.closeTime.split(':').map(Number)
  const closeAt = new Date(openedAt)
  closeAt.setHours(hour, minute, 0, 0)
  return now > closeAt
}

export default function Alerts({ onNav }: { onNav?: (view: string) => void }) {
  const [alertList, setAlertList] = useState<SystemAlert[]>([])
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterSeverity, setFilterSeverity] = useState('all')
  const [filterScope, setFilterScope] = useState('all')
  const [showResolved, setShowResolved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [savingAlertId, setSavingAlertId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const loadAlerts = async () => {
    setLoading(true)
    setError('')
    try {
      const branchResult = await branch.findAll({ limit: 1000 })
      const activeBranches = branchResult.data.filter(item => item.status === 'active')
      const warehouses = activeBranches.filter(item => item.type === 'warehouse')
      const stores = activeBranches.filter(item => item.type === 'retail')
      const [
        branchStockRows,
        centralStockRows,
        counterRows,
        shifts,
        disposals,
        logs,
      ] = await Promise.all([
        Promise.all(stores.map(item => inventory.findStock(item.id))).then(rows => rows.flat()),
        Promise.all(warehouses.map(item => inventory.findStock(item.id))).then(rows => rows.flat()),
        Promise.all(stores.map(item => counterInventory.findBatches(item.id))).then(rows => rows.flat()),
        workShift.findAll(),
        Promise.all(activeBranches.map(item => inventoryTickets.findDisposalTickets(item.id))).then(rows => rows.flat()),
        user.findAuditLogs(),
      ])

      const branchById = new Map(activeBranches.map(item => [item.id, item]))
      const alerts: SystemAlert[] = []

      for (const stock of [...branchStockRows, ...centralStockRows]) {
        const branchRecord = branchById.get(stock.branchId)
        const scopeType = branchRecord?.type === 'warehouse' ? 'warehouse' : 'store'
        const threshold = Number(stock.minThreshold)
        const remainingQty = Number(stock.remainingQuantity)
        if (threshold > 0 && remainingQty < threshold) {
          alerts.push(createAlert({
            id: `stock-${stock.branchId}-${stock.itemType}-${stock.itemCode}`,
            title: remainingQty <= 0 ? 'Mặt hàng đã hết tồn kho' : 'Tồn kho dưới ngưỡng tối thiểu',
            message: `${stock.itemName} đang thấp hơn ngưỡng tồn an toàn đã cấu hình.`,
            category: 'inventory',
            severity: remainingQty <= 0 ? 'critical' : 'warning',
            scopeType,
            branchId: stock.branchId,
            branchName: stock.branchName,
            details: { itemName: stock.itemName, remainingQty, unit: stock.unit },
            targetView: scopeType === 'warehouse' ? 'import' : 'warehouse-transfer',
          }))
        }
        if (stock.expiringSoonBatchCount > 0 && stock.nearestExpiryDate) {
          const expiry = stock.nearestExpiryDate.slice(0, 10)
          const expired = expiry < new Date().toISOString().slice(0, 10)
          alerts.push(createAlert({
            id: `expiry-${stock.branchId}-${stock.itemType}-${stock.itemCode}`,
            title: expired ? 'Lô hàng đã hết hạn' : 'Lô hàng sắp hết hạn',
            message: `${stock.expiringSoonBatchCount} lô ${stock.itemName} cần được kiểm tra và xử lý.`,
            category: 'inventory',
            severity: expired ? 'critical' : 'info',
            scopeType,
            branchId: stock.branchId,
            branchName: stock.branchName,
            details: { itemName: stock.itemName, remainingQty, unit: stock.unit, expiryDate: expiry },
            targetView: 'warehouse-disposal',
          }))
        }
      }

      for (const batch of counterRows) {
        const expired = batch.expiryDate.slice(0, 10) < new Date().toISOString().slice(0, 10)
        if (batch.status !== 'DEPLETED' && !expired) continue
        alerts.push(createAlert({
          id: `counter-${batch.counterId}`,
          title: expired ? 'Lô quầy đã hết hạn' : 'Lô quầy đã hết tồn',
          message: `${batch.itemName} cần được kiểm tra tại khu vực quầy.`,
          category: 'inventory',
          severity: expired ? 'critical' : 'warning',
          scopeType: 'store',
          branchId: batch.branchId,
          branchName: batch.branchName,
          timestamp: batch.createdAt,
          details: {
            itemName: batch.itemName,
            remainingQty: Number(batch.remainingQuantity),
            unit: batch.unit,
            expiryDate: batch.expiryDate.slice(0, 10),
          },
          targetView: 'counter-inventory-audit',
        }))
      }

      for (const shift of shifts) {
        const overtime = isShiftOvertime(shift, activeBranches)
        if (!overtime && shift.differenceStatus !== 'PENDING') continue
        alerts.push(createAlert({
          id: `shift-${shift.shiftId}`,
          title: shift.differenceStatus === 'PENDING' ? 'Ca làm có chênh lệch két chờ xử lý' : 'Ca làm đã quá giờ',
          message: `${shift.employeeName ?? 'Nhân viên'} · ${shift.branchName}`,
          category: 'fraud',
          severity: shift.differenceStatus === 'PENDING' ? 'critical' : 'warning',
          scopeType: branchById.get(shift.branchId)?.type === 'warehouse' ? 'warehouse' : 'store',
          branchId: shift.branchId,
          branchName: shift.branchName,
          timestamp: shift.openTime,
          details: { staffName: shift.employeeName ?? undefined, cashDiff: Number(shift.differenceAmount) },
          targetView: 'hq-monitor',
        }))
      }

      for (const disposal of disposals) {
        if (disposal.processingStatus !== 'pending') continue
        alerts.push(createAlert({
          id: `disposal-${disposal.ticketId}`,
          title: 'Phiếu hao hụt chờ duyệt',
          message: `${disposal.reason} · ${disposal.detailCount ?? 0} dòng hàng cần duyệt.`,
          category: 'operation',
          severity: 'warning',
          scopeType: branchById.get(disposal.branchId)?.type === 'warehouse' ? 'warehouse' : 'store',
          branchId: disposal.branchId,
          branchName: disposal.branchName,
          timestamp: disposal.disposalTime,
          disposalTicketId: disposal.ticketId,
          details: { wasteValue: Number(disposal.totalAmount) },
        }))
      }

      for (const log of logs) {
        if (log.riskLevel === 'INFO') continue
        const diffValue = Number(log.metadataJson?.cashDiff ?? log.metadataJson?.differenceAmount)
        alerts.push(createAlert({
          id: `log-${log.logId}`,
          title: log.actionType,
          message: log.description,
          category: 'fraud',
          severity: log.riskLevel === 'DANGER' ? 'critical' : 'warning',
          scopeType: warehouses.some(item => item.id === log.branchId) ? 'warehouse' : 'store',
          branchId: log.branchId,
          branchName: log.branchName ?? 'Toàn hệ thống',
          timestamp: log.createdAt,
          isResolved: log.verificationStatus !== 'UNVERIFIED',
          logId: log.logId,
          details: {
            staffName: log.employeeName,
            ...(Number.isFinite(diffValue) ? { cashDiff: diffValue } : {}),
          },
        }))
      }

      alerts.sort((left, right) => right.timestamp.localeCompare(left.timestamp))
      setAlertList(alerts)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu cảnh báo.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadAlerts()
  }, [])

  const filtered = useMemo(() => alertList.filter(alert => {
    if (showResolved !== alert.isResolved) return false
    if (filterCategory !== 'all' && alert.category !== filterCategory) return false
    if (filterSeverity !== 'all' && alert.severity !== filterSeverity) return false
    if (filterScope === 'warehouse' && alert.scopeType !== 'warehouse') return false
    if (filterScope === 'store' && alert.scopeType !== 'store') return false
    return true
  }), [alertList, filterCategory, filterScope, filterSeverity, showResolved])

  const unresolvedCritical = alertList.filter(alert => !alert.isResolved && alert.severity === 'critical').length
  const unresolvedWarning = alertList.filter(alert => !alert.isResolved && alert.severity === 'warning').length
  const unresolvedInfo = alertList.filter(alert => !alert.isResolved && alert.severity === 'info').length

  const handleAction = async (alert: SystemAlert) => {
    if (alert.logId !== undefined) {
      setSavingAlertId(alert.id)
      setError('')
      try {
        await user.updateAuditLogStatus(alert.logId, 'VERIFIED')
        await loadAlerts()
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Không cập nhật được trạng thái nhật ký.')
      } finally {
        setSavingAlertId(null)
      }
      return
    }
    if (alert.disposalTicketId !== undefined) {
      setSavingAlertId(alert.id)
      setError('')
      try {
        await inventoryTickets.approveDisposalTicket(alert.disposalTicketId)
        await loadAlerts()
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : 'Không duyệt được phiếu hao hụt.')
      } finally {
        setSavingAlertId(null)
      }
      return
    }
    if (alert.targetView) onNav?.(alert.targetView)
  }

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937', maxWidth: 1200 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24 }}>🚨</span>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>Trung tâm Cảnh báo & Rủi ro Vận hành</h1>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>Cảnh báo được tổng hợp từ tồn kho, ca làm việc, phiếu hao hụt và nhật ký hệ thống.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => void loadAlerts()} disabled={loading} style={buttonStyle('#fff', '#374151')}>
            {loading ? 'Đang tải...' : 'Làm mới'}
          </button>
          <button onClick={() => setShowResolved(previous => !previous)} style={buttonStyle(showResolved ? '#f3f4f6' : '#fff', '#374151')}>
            {showResolved ? '← Cảnh báo chưa xử lý' : 'Đã xác minh'}
          </button>
        </div>
      </div>

      {error && <div role="alert" style={{ marginBottom: 14, padding: '10px 13px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <SummaryCard title="Nghiêm trọng" count={unresolvedCritical} color="#b91c1c" />
        <SummaryCard title="Cảnh báo" count={unresolvedWarning} color="#b45309" />
        <SummaryCard title="Theo dõi" count={unresolvedInfo} color="#0369a1" />
      </div>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <label style={filterStyle}>Nhóm
          <select value={filterCategory} onChange={event => setFilterCategory(event.target.value)} style={selectStyle}>
            <option value="all">Tất cả nhóm</option><option value="fraud">Ca làm & két tiền</option><option value="inventory">Tồn kho & HSD</option><option value="operation">Hao hụt & vận hành</option>
          </select>
        </label>
        <label style={filterStyle}>Vị trí
          <select value={filterScope} onChange={event => setFilterScope(event.target.value)} style={selectStyle}>
            <option value="all">Toàn hệ thống</option><option value="warehouse">Kho tổng</option><option value="store">Cửa hàng</option>
          </select>
        </label>
        <label style={filterStyle}>Mức độ
          <select value={filterSeverity} onChange={event => setFilterSeverity(event.target.value)} style={selectStyle}>
            <option value="all">Tất cả</option><option value="critical">Nghiêm trọng</option><option value="warning">Cảnh báo</option><option value="info">Theo dõi</option>
          </select>
        </label>
        <span style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>Đang hiển thị <strong>{filtered.length}</strong> cảnh báo</span>
      </div>

      {loading ? <div style={emptyStyle}>Đang tải cảnh báo từ hệ thống...</div> : filtered.length === 0 ? (
        <div style={emptyStyle}>Không có cảnh báo phù hợp với bộ lọc.</div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {filtered.map(alert => {
            const critical = alert.severity === 'critical'
            const warning = alert.severity === 'warning'
            const accent = critical ? '#b91c1c' : warning ? '#b45309' : '#0369a1'
            return (
              <article key={alert.id} style={{ background: '#fff', border: `1.5px solid ${critical ? '#fecaca' : warning ? '#fed7aa' : '#bae6fd'}`, borderRadius: 10, padding: '16px 20px', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                <div style={{ width: 38, height: 38, borderRadius: 8, background: critical ? '#fee2e2' : warning ? '#ffedd5' : '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
                  {critical ? '🚨' : warning ? '⚠️' : 'ℹ️'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: alert.scopeType === 'warehouse' ? '#eff6ff' : '#fef3c7', color: alert.scopeType === 'warehouse' ? '#1d4ed8' : '#92400e' }}>{alert.branchName}</span>
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: critical ? '#fee2e2' : warning ? '#ffedd5' : '#e0f2fe', color: accent }}>{severityLabel[alert.severity]}</span>
                    <span style={{ fontSize: 11, color: '#9ca3af' }}>{formatTime(alert.timestamp)}</span>
                  </div>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#111827', marginBottom: 3 }}>{alert.title}</div>
                  <div style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.4, marginBottom: 8 }}>{alert.message}</div>
                  {alert.details && (
                    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '8px 12px', fontSize: 12, display: 'inline-flex', gap: 16, flexWrap: 'wrap', color: '#374151' }}>
                      {alert.details.staffName && <span>Nhân sự: <strong>{alert.details.staffName}</strong></span>}
                      {alert.details.cashDiff !== undefined && alert.details.cashDiff !== 0 && <span>Chênh lệch: <strong style={{ color: '#dc2626' }}>{fmt(alert.details.cashDiff)}</strong></span>}
                      {alert.details.itemName && <span>Mặt hàng: <strong>{alert.details.itemName}</strong></span>}
                      {alert.details.remainingQty !== undefined && <span>Tồn: <strong>{alert.details.remainingQty} {alert.details.unit}</strong></span>}
                      {alert.details.expiryDate && <span>Hạn dùng: <strong>{alert.details.expiryDate}</strong></span>}
                      {alert.details.wasteValue !== undefined && <span>Thiệt hại: <strong>{fmt(alert.details.wasteValue)}</strong></span>}
                    </div>
                  )}
                </div>
                <button onClick={() => void handleAction(alert)} disabled={savingAlertId === alert.id || (alert.isResolved && alert.logId !== undefined)} style={buttonStyle('#00a884', '#fff')}>
                  {savingAlertId === alert.id ? 'Đang xử lý...' : alert.logId ? alert.isResolved ? 'Đã xác minh' : 'Xác minh' : alert.disposalTicketId ? 'Duyệt phiếu' : 'Mở màn hình'}
                </button>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

const filterStyle = { display: 'grid', gap: 5, fontSize: 12, color: '#6b7280', fontWeight: 500 }
const selectStyle = { padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }
const emptyStyle = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 36, textAlign: 'center' as const, color: '#9ca3af' }

function buttonStyle(background: string, color: string) {
  return { padding: '7px 12px', fontSize: 12, fontWeight: 600, background, color, border: '1px solid #d1d5db', borderRadius: 6, cursor: 'pointer' }
}

function SummaryCard({ title, count, color }: { title: string; count: number; color: string }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderLeft: `4px solid ${color}`, borderRadius: 8, padding: '12px 16px' }}>
      <div style={{ fontSize: 11, fontWeight: 700, color, textTransform: 'uppercase' }}>{title}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color, margin: '4px 0 2px' }}>{count}</div>
      <div style={{ fontSize: 11.5, color: '#6b7280' }}>Đang cần theo dõi</div>
    </div>
  )
}
