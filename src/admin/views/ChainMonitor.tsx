import { useEffect, useState } from 'react'
import {
  authStore,
  branch,
  counterInventory,
  inventory,
  inventoryTickets,
  user,
  workShift,
  type AuditLogRecord,
  type WorkShiftRecord,
} from '../lib/api'
import type { Store } from '../data/mockData'
import { useToast } from '../components/ToastProvider'

type Tab = 'shifts' | 'inventory' | 'waste' | 'audit' | 'logs'

const fmt = (value: number | string) =>
  `${Number(value).toLocaleString('vi-VN')}đ`

export default function ChainMonitor({
  branchId,
  managerMode = false,
}: {
  branchId?: number
  managerMode?: boolean
}) {
  const showToast = useToast()
  const [tab, setTab] = useState<Tab>('shifts')
  const [stockTab, setStockTab] = useState<'branch' | 'counter' | 'central'>('branch')
  const [branches, setBranches] = useState<Store[]>([])
  const [branchFilter, setBranchFilter] = useState(branchId ? String(branchId) : 'ALL')
  const [shifts, setShifts] = useState<WorkShiftRecord[]>([])
  const [branchStock, setBranchStock] = useState<Awaited<ReturnType<typeof inventory.findStock>>>([])
  const [counterBatches, setCounterBatches] = useState<Awaited<ReturnType<typeof counterInventory.findBatches>>>([])
  const [centralStock, setCentralStock] = useState<Awaited<ReturnType<typeof inventory.findStock>>>([])
  const [disposals, setDisposals] = useState<Awaited<ReturnType<typeof inventoryTickets.findDisposalTickets>>>([])
  const [audits, setAudits] = useState<Awaited<ReturnType<typeof inventoryTickets.findAuditTickets>>>([])
  const [logs, setLogs] = useState<AuditLogRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedShift, setSelectedShift] = useState<WorkShiftRecord | null>(null)
  const [actualCash, setActualCash] = useState('')
  const [differenceStatus, setDifferenceStatus] = useState<'storeExpense' | 'refundCustomer'>('storeExpense')
  const [savingShift, setSavingShift] = useState(false)

  const identity = authStore.getIdentity()
  const effectiveBranchId = managerMode ? branchId : (branchFilter === 'ALL' ? undefined : Number(branchFilter))

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const branchResult = await branch.findAll({ page: 1, limit: 100 })
      const branchData = branchResult.data
      setBranches(branchData)

      const retailBranches = branchData.filter(item => item.type === 'retail')
      const selectedBranches = effectiveBranchId
        ? retailBranches.filter(item => item.id === effectiveBranchId)
        : retailBranches
      const centralBranches = branchData.filter(item => item.type === 'warehouse')

      const [shiftRows, branchStockRows, counterRows, disposalRows, auditRows, centralRows] =
        await Promise.all([
          workShift.findAll({ branchId: effectiveBranchId }),
          Promise.all(selectedBranches.map(item => inventory.findStock(item.id))).then(rows => rows.flat()),
          Promise.all(selectedBranches.map(item => counterInventory.findBatches(item.id))).then(rows => rows.flat()),
          Promise.all(selectedBranches.map(item => inventoryTickets.findDisposalTickets(item.id))).then(rows => rows.flat()),
          Promise.all(selectedBranches.map(item => inventoryTickets.findAuditTickets(item.id))).then(rows => rows.flat()),
          Promise.all(centralBranches.map(item => inventory.findStock(item.id))).then(rows => rows.flat()),
        ])

      setShifts(shiftRows)
      setBranchStock(branchStockRows)
      setCounterBatches(counterRows)
      setDisposals(disposalRows)
      setAudits(auditRows)
      setCentralStock(centralRows)

      const logRows = await user.findAuditLogs(effectiveBranchId)
      setLogs(logRows)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu giám sát.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [effectiveBranchId])

  const isOvertime = (shift: WorkShiftRecord) => {
    if (shift.shiftStatus !== 'open') return false
    const branchRow = branches.find(item => item.id === shift.branchId)
    const closeTime = branchRow?.closeTime
    if (!closeTime) return Date.now() - new Date(shift.openTime).getTime() > 12 * 60 * 60 * 1000
    const openDate = new Date(shift.openTime)
    const now = new Date()
    if (openDate.toDateString() !== now.toDateString()) return true
    const [hour, minute] = closeTime.split(':').map(Number)
    const closeDate = new Date(openDate)
    closeDate.setHours(hour, minute, 0, 0)
    return now > closeDate
  }

  const branchAlerts = branchStock.filter(item =>
    Number(item.remainingQuantity) < Number(item.minThreshold)
    || (item.nearestExpiryDate && new Date(item.nearestExpiryDate).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000),
  )
  const counterAlerts = counterBatches.filter(item =>
    item.status === 'DEPLETED'
    || new Date(item.expiryDate).getTime() <= Date.now(),
  )
  const centralAlerts = centralStock.filter(item =>
    Number(item.remainingQuantity) <= Number(item.minThreshold),
  )
  const shiftAlerts = shifts.filter(item => isOvertime(item) || item.differenceStatus === 'PENDING').length
  const abnormalLogs = logs.filter(item => item.riskLevel !== 'INFO').length

  const closeShift = async () => {
    if (!selectedShift || savingShift) return
    const shiftId = selectedShift.shiftId
    const expected = Number(selectedShift.expectedCash)
    setSavingShift(true)
    setError('')
    try {
      await workShift.close(shiftId, actualCash === '' ? expected : Number(actualCash))
      setSelectedShift(null)
      setActualCash('')
      showToast('Đã chốt ca và xác nhận tiền két.')
      await load()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không thể chốt ca.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSavingShift(false)
    }
  }

  const resolveShift = async (shift: WorkShiftRecord) => {
    if (savingShift) return
    setSavingShift(true)
    setError('')
    try {
      await workShift.resolveDifference(shift.shiftId, differenceStatus)
      setSelectedShift(null)
      showToast('Đã xác nhận xử lý chênh lệch két tiền.')
      await load()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không thể xử lý chênh lệch két tiền.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSavingShift(false)
    }
  }

  const confirmAudit = async (ticketId: number) => {
    await inventoryTickets.confirmAuditTicket(ticketId)
    await load()
  }

  const updateLogStatus = async (log: AuditLogRecord, status: 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED') => {
    await user.updateAuditLogStatus(log.logId, status, log.employeeId ?? undefined)
    await load()
  }

  const tabs: Array<{ id: Tab; label: string; badge: number }> = [
    { id: 'shifts', label: 'Ca làm & Két tiền', badge: shiftAlerts },
    { id: 'inventory', label: 'Kho cửa hàng / quầy / tổng', badge: branchAlerts.length + counterAlerts.length + centralAlerts.length },
    { id: 'waste', label: 'Hao hụt hàng hóa', badge: disposals.filter(item => item.processingStatus === 'pending').length },
    { id: 'audit', label: 'Chênh lệch kiểm kê', badge: audits.filter(item => item.processingStatus === 'pending').length },
    { id: 'logs', label: 'Cảnh báo & Nhật ký', badge: abnormalLogs },
  ]

  return (
    <div style={{ padding: 24, maxWidth: 1200, width: '100%', boxSizing: 'border-box', color: '#1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 20, margin: 0 }}>Giám sát vận hành theo ngưỡng</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 12.5 }}>
            {managerMode ? 'Phạm vi: chi nhánh được phân quyền' : effectiveBranchId ? `Chi nhánh ID ${effectiveBranchId}` : 'Toàn hệ thống'}
          </p>
        </div>
        {!managerMode && (
          <select value={branchFilter} onChange={event => setBranchFilter(event.target.value)} style={{ padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: 6 }}>
            <option value="ALL">Tất cả chi nhánh</option>
            {branches.filter(item => item.type === 'retail').map(item => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        )}
      </div>

      {error && <div role="alert" style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 8, background: '#fef2f2', color: '#b91c1c' }}>{error}</div>}
      {loading ? (
        <div style={{ padding: 24, color: '#64748b' }}>Đang tải dữ liệu giám sát...</div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 16 }}>
            {([
              { label: 'Ca đang mở', value: shifts.filter(item => item.shiftStatus === 'open').length, color: '#059669' },
              { label: 'Ca quá giờ / lệch két', value: shiftAlerts, color: '#dc2626' },
              { label: 'Cảnh báo tồn kho', value: branchAlerts.length + counterAlerts.length + centralAlerts.length, color: '#d97706' },
              { label: 'Thao tác bất thường', value: abnormalLogs, color: '#7c3aed' },
            ] as const).map(kpi => (
              <div key={kpi.label} style={{ background: '#fff', border: '1px solid #e5e7eb', borderLeft: `4px solid ${kpi.color}`, borderRadius: 8, padding: 14 }}>
                <div style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{kpi.label}</div>
                <div style={{ color: kpi.color, fontSize: 20, fontWeight: 800, marginTop: 4 }}>{kpi.value}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 4, borderBottom: '1px solid #e5e7eb', marginBottom: 14, overflowX: 'auto' }}>
            {tabs.map(item => (
              <button key={item.id} onClick={() => setTab(item.id)} style={{ padding: '10px 12px', border: 'none', borderBottom: tab === item.id ? '2px solid #0d9488' : '2px solid transparent', background: 'none', color: tab === item.id ? '#0d9488' : '#4b5563', fontWeight: tab === item.id ? 800 : 600, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {item.label}{item.badge > 0 && <span style={{ marginLeft: 6, background: '#ef4444', color: '#fff', borderRadius: 99, padding: '1px 6px', fontSize: 10 }}>{item.badge}</span>}
              </button>
            ))}
          </div>

          {tab === 'shifts' && (
            <Table headers={['Mã ca', 'Chi nhánh', 'Nhân viên', 'Thời gian', 'Doanh thu', 'Két thực tế', 'Chênh lệch', 'Trạng thái', 'Xử lý']}>
              {shifts.map(shift => {
                const overtime = isOvertime(shift)
                const diff = Number(shift.differenceAmount)
                return (
                  <tr key={shift.shiftId} style={{ background: overtime ? '#fef2f2' : 'transparent' }}>
                    <td className="mono">{shift.shiftCode}</td>
                    <td>{shift.branchName}</td>
                    <td>{shift.employeeName ?? '—'}</td>
                    <td>{new Date(shift.openTime).toLocaleString('vi-VN')}<br />→ {shift.closeTime ? new Date(shift.closeTime).toLocaleString('vi-VN') : 'Đang mở'}</td>
                    <td className="mono">{fmt(shift.revenue)}</td>
                    <td className="mono">{shift.shiftStatus === 'open' ? '—' : fmt(shift.actualBalance)}</td>
                    <td className="mono" style={{ color: diff < 0 ? '#dc2626' : diff > 0 ? '#2563eb' : '#059669', fontWeight: 700 }}>{shift.shiftStatus === 'open' ? '—' : diff === 0 ? 'Khớp' : fmt(diff)}</td>
                    <td>{overtime ? <Badge red>Quá giờ chưa đóng</Badge> : <Badge green={shift.shiftStatus === 'open'}>{shift.shiftStatus === 'open' ? 'Đang mở' : 'Đã đóng'}</Badge>}</td>
                    <td>
                      {shift.shiftStatus === 'open'
                        ? <button className="btn btn-secondary" onClick={() => { setSelectedShift(shift); setActualCash(String(shift.expectedCash)) }}>Chốt két</button>
                        : shift.differenceStatus === 'PENDING'
                          ? <button className="btn btn-danger" onClick={() => { setSelectedShift(shift); setActualCash(String(shift.actualBalance)) }}>Xác nhận lệch</button>
                          : <span style={{ color: '#94a3b8', fontSize: 12 }}>Không có</span>}
                    </td>
                  </tr>
                )
              })}
              {shifts.length === 0 && <Empty colSpan={9} text="Không có ca làm trong phạm vi." />}
            </Table>
          )}

          {tab === 'inventory' && (
            <div>
              <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                {(['branch', 'counter', 'central'] as const).map(sub => (
                  (!managerMode || sub !== 'central') && (
                    <button key={sub} className="btn" onClick={() => setStockTab(sub)} style={{ background: stockTab === sub ? '#0f172a' : '#fff', color: stockTab === sub ? '#fff' : '#374151' }}>
                      {sub === 'branch' ? 'Kho cửa hàng' : sub === 'counter' ? 'Kho quầy & BTP' : 'Kho tổng'}
                    </button>
                  )
                ))}
              </div>
              {stockTab === 'branch' && (
                <Table headers={['Mã lô', 'Chi nhánh', 'Mặt hàng', 'Tồn / Ngưỡng', 'Hạn gần nhất', 'Cảnh báo']}>
                  {branchStock.map(item => {
                    const low = Number(item.remainingQuantity) < Number(item.minThreshold)
                    const expiring = item.nearestExpiryDate && new Date(item.nearestExpiryDate).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000
                    return <tr key={`${item.branchId}-${item.itemCode}`} style={{ background: low || expiring ? '#fffbeb' : 'transparent' }}>
                      <td className="mono">{item.itemCode}</td><td>{item.branchName}</td><td style={{ fontWeight: 700 }}>{item.itemName}</td>
                      <td className="mono" style={{ color: low ? '#dc2626' : '#059669', fontWeight: 700 }}>{item.remainingQuantity} / {item.minThreshold} {item.unit}</td>
                      <td>{item.nearestExpiryDate ? new Date(item.nearestExpiryDate).toLocaleDateString('vi-VN') : '—'}</td>
                      <td>{low || expiring ? <Badge red>Đề xuất nhập / điều chuyển</Badge> : <Badge green>An toàn</Badge>}</td>
                    </tr>
                  })}
                  {branchStock.length === 0 && <Empty colSpan={6} text="Chưa có tồn kho trong phạm vi." />}
                </Table>
              )}
              {stockTab === 'counter' && (
                <Table headers={['Mã mẻ', 'Chi nhánh', 'Nguyên liệu / BTP', 'Tồn quầy', 'Hạn dùng', 'Trạng thái POS']}>
                  {counterBatches.map(item => {
                    const expired = new Date(item.expiryDate).getTime() <= Date.now()
                    const depleted = item.status === 'DEPLETED'
                    return <tr key={item.counterId} style={{ background: expired ? '#fef2f2' : depleted ? '#fff7ed' : 'transparent' }}>
                      <td className="mono">{item.batchCode}</td><td>{item.branchName}</td><td style={{ fontWeight: 700 }}>{item.itemName}</td>
                      <td className="mono">{item.remainingQuantity} {item.unit}</td><td>{new Date(item.expiryDate).toLocaleString('vi-VN')}</td>
                      <td>{expired ? <Badge red>Quá hạn — Khóa bán trên POS</Badge> : depleted ? <Badge orange>Đã hết — Cần nấu/chuyển mới</Badge> : <Badge green>Được phép bán</Badge>}</td>
                    </tr>
                  })}
                  {counterBatches.length === 0 && <Empty colSpan={6} text="Chưa có lô quầy." />}
                </Table>
              )}
              {stockTab === 'central' && identity?.roleCode === 'ADMIN' && (
                <Table headers={['Mã mặt hàng', 'Kho tổng', 'Tồn tổng', 'Ngưỡng', 'Cảnh báo']}>
                  {centralStock.map(item => {
                    const zero = Number(item.remainingQuantity) === 0
                    const low = Number(item.remainingQuantity) < Number(item.minThreshold)
                    return <tr key={`${item.branchId}-${item.itemCode}`} style={{ background: zero ? '#fef2f2' : 'transparent' }}>
                      <td className="mono">{item.itemCode}</td><td>{item.branchName}</td><td className="mono" style={{ color: zero ? '#dc2626' : '#111827', fontWeight: 800 }}>{item.remainingQuantity} {item.unit}</td>
                      <td>{item.minThreshold} {item.unit}</td><td>{zero ? <Badge red>Tồn 0 — Tạo PO mua hàng</Badge> : low ? <Badge orange>Sắp thiếu hụt</Badge> : <Badge green>Đủ tồn</Badge>}</td>
                    </tr>
                  })}
                </Table>
              )}
            </div>
          )}

          {tab === 'waste' && (
            <Table headers={['Mã phiếu', 'Chi nhánh', 'Giá trị hao hụt', 'Lý do', 'Trạng thái', 'Ngưỡng cảnh báo']}>
              {disposals.map(item => (
                <tr key={item.ticketId} style={{ background: item.processingStatus === 'pending' ? '#fff7ed' : 'transparent' }}>
                  <td className="mono">{item.ticketCode}</td><td>{item.branchName}</td><td className="mono" style={{ color: '#dc2626', fontWeight: 800 }}>{fmt(item.totalAmount)}</td>
                  <td>{item.reason}</td><td>{item.processingStatus === 'pending' ? <Badge orange>Chờ duyệt</Badge> : <Badge green>Hoàn tất</Badge>}</td>
                  <td>{Number(item.totalAmount) > 50000 ? <Badge red>Vượt mức nguy hiểm</Badge> : <Badge green>Dưới 5% giá trị tham chiếu</Badge>}</td>
                </tr>
              ))}
              {disposals.length === 0 && <Empty colSpan={6} text="Chưa có phiếu hao hụt." />}
            </Table>
          )}

          {tab === 'audit' && (
            <Table headers={['Phiếu kiểm kê', 'Chi nhánh', 'Tổng dòng', 'Thời gian', 'Giải trình', 'Trạng thái', 'Xử lý']}>
              {audits.map(item => (
                <tr key={item.ticketId} style={{ background: item.processingStatus === 'pending' ? '#fffbeb' : 'transparent' }}>
                  <td className="mono">{item.ticketCode}</td><td>{item.branchName}</td><td className="mono">{item.detailCount ?? 0}</td>
                  <td>{new Date(item.auditTime).toLocaleString('vi-VN')}</td><td>{item.note ?? '—'}</td>
                  <td>{item.processingStatus === 'pending' ? <Badge orange>Chờ cân bằng</Badge> : <Badge green>Đã cân bằng</Badge>}</td>
                  <td>{item.processingStatus === 'pending' && <button className="btn btn-secondary" onClick={() => void confirmAudit(item.ticketId)}>Xác nhận cân bằng kho</button>}</td>
                </tr>
              ))}
              {audits.length === 0 && <Empty colSpan={7} text="Chưa có phiếu kiểm kê." />}
            </Table>
          )}

          {tab === 'logs' && (
            <Table headers={['Thời gian', 'Chi nhánh', 'Tài khoản', 'Hành động', 'Chi tiết', 'Mức độ', 'Trạng thái']}>
              {logs.map(log => (
                <tr key={log.logId} style={{ background: log.riskLevel === 'DANGER' ? '#fef2f2' : 'transparent' }}>
                  <td className="mono">{new Date(log.createdAt).toLocaleString('vi-VN')}</td><td>{log.branchName ?? 'Toàn hệ thống'}</td>
                  <td>{log.employeeName}</td><td className="mono">{log.actionType}</td><td>{log.description}</td>
                  <td>{log.riskLevel === 'DANGER' ? <Badge red>Nguy hiểm</Badge> : log.riskLevel === 'WARNING' ? <Badge orange>Ghi nhận bất thường</Badge> : <Badge blue>Thông tin</Badge>}</td>
                  <td>
                    {log.riskLevel === 'INFO' ? <span style={{ color: '#94a3b8' }}>—</span> : (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        <select value={log.verificationStatus} onChange={event => void updateLogStatus(log, event.target.value as 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED')} style={{ fontSize: 11, padding: '5px' }}>
                          <option value="UNVERIFIED">Chưa xác minh</option>
                          <option value="VERIFIED">Đã xác minh</option>
                          <option value="SUSPICIOUS">Nghi vấn gian lận</option>
                          <option value="LOCKED">Khóa tài khoản</option>
                        </select>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && <Empty colSpan={7} text="Chưa có nhật ký." />}
            </Table>
          )}
        </>
      )}

      {selectedShift && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 10, width: '100%', maxWidth: 420, padding: 24 }}>
            <h3 style={{ marginTop: 0 }}>{selectedShift.shiftStatus === 'open' ? 'Chốt ca & tiền két' : 'Xử lý chênh lệch két tiền'}</h3>
            <p style={{ color: '#64748b', fontSize: 13 }}>{selectedShift.shiftCode} · {selectedShift.employeeName}</p>
            {selectedShift.shiftStatus === 'open' && (
              <label style={{ display: 'block', marginBottom: 12, fontSize: 13 }}>Tiền thực tế trong két
                <input type="number" min={0} value={actualCash} onChange={event => setActualCash(event.target.value)} style={{ width: '100%', marginTop: 6 }} />
              </label>
            )}
            {selectedShift.shiftStatus !== 'open' && (
              <label style={{ display: 'block', marginBottom: 12, fontSize: 13 }}>Phương án xử lý
                <select value={differenceStatus} onChange={event => setDifferenceStatus(event.target.value as typeof differenceStatus)} style={{ width: '100%', marginTop: 6 }}>
                  <option value="storeExpense">Hạch toán chi phí quán</option>
                  <option value="refundCustomer">Hoàn trả khách hàng</option>
                </select>
              </label>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button className="btn btn-secondary" disabled={savingShift} onClick={() => setSelectedShift(null)}>Hủy</button>
              <button className="btn btn-primary" disabled={savingShift}
                onClick={() => void (selectedShift.shiftStatus === 'open' ? closeShift() : resolveShift(selectedShift))}>
                {savingShift ? 'Đang xử lý...' : 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="card-scroll" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <table style={{ minWidth: 800 }}>
        <thead><tr>{headers.map(header => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Empty({ colSpan, text }: { colSpan: number; text: string }) {
  return <tr><td colSpan={colSpan} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>{text}</td></tr>
}

function Badge({ children, red, orange, green, blue }: { children: React.ReactNode; red?: boolean; orange?: boolean; green?: boolean; blue?: boolean }) {
  const style = red
    ? { background: '#fee2e2', color: '#b91c1c' }
    : orange
      ? { background: '#fef3c7', color: '#92400e' }
      : blue
        ? { background: '#eff6ff', color: '#1d4ed8' }
        : { background: '#dcfce7', color: '#15803d' }
  return <span style={{ ...style, padding: '3px 8px', borderRadius: 99, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</span>
}
