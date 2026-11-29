import { useEffect, useMemo, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { useToast } from '../components/ToastProvider'
import { branch as branchApi, inventory as inventoryApi, inventoryTickets } from '../lib/api'
import type { Store } from '../data/mockData'
import type { InventoryBatchRecord } from '../lib/api/inventory'
import type { AuditTicket } from '../lib/api/inventoryTickets'

function toNumber(value: number | string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

export default function Inventory({ storeId, storeName }: { storeId?: number; storeName?: string }) {
  const showToast = useToast()
  const isHQMode = storeId === undefined
  const [branches, setBranches] = useState<Store[]>([])
  const [tickets, setTickets] = useState<AuditTicket[]>([])
  const [batches, setBatches] = useState<InventoryBatchRecord[]>([])
  const [targetBranchId, setTargetBranchId] = useState('')
  const [filterBranch, setFilterBranch] = useState(isHQMode ? 'all' : String(storeId))
  const [selectedBatches, setSelectedBatches] = useState<Record<number, boolean>>({})
  const [physicalQuantities, setPhysicalQuantities] = useState<Record<number, string>>({})
  const [note, setNote] = useState('')
  const [search, setSearch] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingTicket, setEditingTicket] = useState<AuditTicket | null>(null)
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null)
  const [ticketDetails, setTicketDetails] = useState<Record<number, AuditTicket>>({})
  const [loadingTicketId, setLoadingTicketId] = useState<number | null>(null)
  const [savingTicketId, setSavingTicketId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingBatches, setIsLoadingBatches] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const activeBranches = branches.filter(branch => branch.status === 'active')
  const selectedBatchCount = Object.values(selectedBatches).filter(Boolean).length
  const filteredTickets = useMemo(() => tickets.filter(ticket => {
    const matchesBranch = filterBranch === 'all' || ticket.branchId === Number(filterBranch)
    const query = search.trim().toLocaleLowerCase('vi')
    return matchesBranch && (!query || `${ticket.ticketCode} ${ticket.branchName}`.toLocaleLowerCase('vi').includes(query))
  }), [tickets, filterBranch, search])

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [branchRecords, auditRecords] = await Promise.all([
          isHQMode
            ? branchApi.findAll({ limit: 1000 }).then(result => result.data.filter(branch => branch.status === 'active'))
            : Promise.resolve([] as Store[]),
          inventoryTickets.findAuditTickets(isHQMode ? undefined : storeId),
        ])
        const defaultBranchId = isHQMode
          ? branchRecords.find(branch => branch.type === 'warehouse')?.id
          : storeId
        if (defaultBranchId === undefined) throw new Error('Không tìm thấy chi nhánh đang hoạt động để kiểm kê.')
        if (!active) return
        setBranches(branchRecords)
        setTickets(auditRecords)
        setTargetBranchId(String(defaultBranchId))
        if (!isHQMode) setFilterBranch(String(defaultBranchId))
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu kiểm kê.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [isHQMode, storeId])

  useEffect(() => {
    if (!targetBranchId) {
      setBatches([])
      return
    }
    let active = true
    setIsLoadingBatches(true)
    inventoryApi.findBatches(Number(targetBranchId))
      .then(records => {
        if (active) {
          setBatches(records)
          if (editingTicket?.branchId === Number(targetBranchId)) {
            const details = editingTicket.details ?? []
            setSelectedBatches(Object.fromEntries(details.map(detail => [detail.batchId, true])))
            setPhysicalQuantities(Object.fromEntries(details.map(detail => [
              detail.batchId,
              detail.physicalQuantity == null ? '' : String(detail.physicalQuantity),
            ])))
          } else {
            setSelectedBatches({})
            setPhysicalQuantities(Object.fromEntries(records.map(batch => [batch.batchId, String(toNumber(batch.remainingQuantity))])))
          }
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được tồn lô để kiểm kê.')
      })
      .finally(() => {
        if (active) setIsLoadingBatches(false)
      })
    return () => { active = false }
  }, [targetBranchId, editingTicket])

  const reloadTickets = async () => {
    try {
      setTickets(await inventoryTickets.findAuditTickets(isHQMode ? undefined : storeId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được phiếu kiểm kê.')
    }
  }

  const reloadBatches = async () => {
    if (!targetBranchId) return
    setIsLoadingBatches(true)
    try {
      const records = await inventoryApi.findBatches(Number(targetBranchId))
      setBatches(records)
      setSelectedBatches({})
      setPhysicalQuantities(Object.fromEntries(records.map(batch => [batch.batchId, String(toNumber(batch.remainingQuantity))])))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được tồn kho.')
    } finally {
      setIsLoadingBatches(false)
    }
  }

  const createTicket = async () => {
    if (!targetBranchId) {
      setError('Chọn chi nhánh cần kiểm kê.')
      return
    }
    if (selectedBatchCount === 0) {
      setError('Chọn ít nhất một lô để kiểm kê.')
      return
    }
    const details: Array<{ batchId: number; physicalQuantity?: number }> = batches.flatMap(batch => {
      if (!selectedBatches[batch.batchId]) return []
      const rawQuantity = physicalQuantities[batch.batchId]?.trim() ?? ''
      if (!rawQuantity) return [{ batchId: batch.batchId }]
      const physicalQuantity = Number(rawQuantity)
      return [{ batchId: batch.batchId, physicalQuantity }]
    })
    const invalidQuantity = details.some(detail => {
      const batch = batches.find(item => item.batchId === detail.batchId)
      return !batch || (
        detail.physicalQuantity !== undefined
        && (!Number.isFinite(detail.physicalQuantity)
          || detail.physicalQuantity < 0
          || detail.physicalQuantity > toNumber(batch.quantity))
      )
    })
    if (invalidQuantity) {
      setError('Số lượng thực tế phải hợp lệ và không vượt quá số lượng ban đầu của lô.')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      const input = {
        branchId: Number(targetBranchId),
        note: note.trim(),
        details,
      }
      const ticket = editingTicket
        ? await inventoryTickets.updateAuditTicket(editingTicket.ticketId, input)
        : await inventoryTickets.createAuditTicket(input)
      setEditingTicket(null)
      setShowCreateForm(false)
      setSelectedBatches({})
      setNote('')
      await reloadTickets()
      showToast(`Đã lưu bản nháp ${ticket.ticketCode}.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tạo được phiếu kiểm kê.')
    } finally {
      setIsSaving(false)
    }
  }

  const editTicket = async (ticket: AuditTicket) => {
    setIsSaving(true)
    setError('')
    try {
      const detail = await inventoryTickets.getAuditTicket(ticket.ticketId)
      setEditingTicket(detail)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
      setTargetBranchId(String(detail.branchId))
      setNote(detail.note ?? '')
      setShowCreateForm(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được bản nháp kiểm kê.')
    } finally {
      setIsSaving(false)
    }
  }

  const cancelEdit = () => {
    setEditingTicket(null)
    setSelectedBatches({})
    setNote('')
    setShowCreateForm(false)
  }

  const cancelTicket = async (ticket: AuditTicket) => {
    if (!window.confirm(`Hủy đợt kiểm kê ${ticket.ticketCode}?`)) return
    setSavingTicketId(ticket.ticketId)
    setError('')
    try {
      await inventoryTickets.cancelAuditTicket(ticket.ticketId)
      await reloadTickets()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không hủy được đợt kiểm kê.')
    } finally {
      setSavingTicketId(null)
    }
  }

  const confirmTicket = async (ticket: AuditTicket) => {
    if (!window.confirm(`Chốt phiếu ${ticket.ticketCode}? Tồn lô sẽ được cập nhật theo số lượng thực tế.`)) return
    setSavingTicketId(ticket.ticketId)
    setError('')
    try {
      await inventoryTickets.confirmAuditTicket(ticket.ticketId)
      await Promise.all([reloadTickets(), reloadBatches()])
      setTicketDetails(previous => {
        const next = { ...previous }
        delete next[ticket.ticketId]
        return next
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không chốt được phiếu kiểm kê.')
    } finally {
      setSavingTicketId(null)
    }
  }

  const toggleTicket = async (ticket: AuditTicket) => {
    if (expandedTicketId === ticket.ticketId) {
      setExpandedTicketId(null)
      return
    }
    setExpandedTicketId(ticket.ticketId)
    if (ticketDetails[ticket.ticketId]) return
    setLoadingTicketId(ticket.ticketId)
    setError('')
    try {
      const detail = await inventoryTickets.getAuditTicket(ticket.ticketId)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết phiếu kiểm kê.')
    } finally {
      setLoadingTicketId(null)
    }
  }

  const diffCount = (ticket: AuditTicket) => ticketDetails[ticket.ticketId]?.details?.filter(detail => detail.differenceQuantity != null && toNumber(detail.differenceQuantity) !== 0).length ?? null

  return (
    <div style={{ padding: '22px 28px', width: '100%', boxSizing: 'border-box', overflowY: 'auto', color: '#1f2937' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 17 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>{isHQMode ? 'Kiểm kê kho tổng' : 'Kiểm kê kho chi nhánh'}</h1>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>{isHQMode ? 'Đối chiếu tồn sổ và số lượng thực tế theo từng lô hàng.' : `Đối chiếu tồn lô tại ${storeName || 'chi nhánh'}.`}</p>
        </div>
        <button onClick={() => { setError(''); setEditingTicket(null); setShowCreateForm(value => !value) }} disabled={isLoading || batches.length === 0} style={buttonStyle('#00a884', isLoading || batches.length === 0)}>
          {showCreateForm ? 'Đóng biểu mẫu' : '+ Tạo phiếu kiểm kê'}
        </button>
      </header>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      {showCreateForm && (
        <section style={{ marginBottom: 18, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9, padding: 17 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>{editingTicket ? `Tiếp tục ${editingTicket.ticketCode}` : 'Kiểm kê theo lô'}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 1fr) minmax(220px, 2fr)', gap: 10, marginBottom: 12 }}>
            {isHQMode ? (
              <label style={labelStyle}>Kho / chi nhánh
                <select value={targetBranchId} onChange={event => setTargetBranchId(event.target.value)} disabled={Boolean(editingTicket)} style={inputStyle}>
                  {activeBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>)}
                </select>
              </label>
            ) : <div style={{ ...labelStyle, alignContent: 'start' }}>Chi nhánh<strong>{storeName || activeBranches.find(branch => branch.id === Number(targetBranchId))?.name}</strong></div>}
            <label style={labelStyle}>Ghi chú
              <input value={note} onChange={event => setNote(event.target.value)} style={inputStyle} placeholder="Ví dụ: kiểm kê cuối ngày" />
            </label>
          </div>
          <div style={{ maxHeight: 390, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: 7 }}>
            <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse', fontSize: 12 }}>
              <thead><tr style={{ position: 'sticky', top: 0, background: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                <th style={thStyle}>Chọn</th><th style={thStyle}>Lô / mặt hàng</th><th style={thStyle}>Trạng thái</th><th style={{ ...thStyle, textAlign: 'right' }}>Tồn sổ</th><th style={thStyle}>Thực tế</th>
              </tr></thead>
              <tbody>
                {isLoadingBatches ? <tr><td colSpan={5} style={emptyCell}>Đang tải lô hàng...</td></tr> : batches.map(batch => (
                  <tr key={batch.batchId} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={tdStyle}><input type="checkbox" checked={Boolean(selectedBatches[batch.batchId])} onChange={event => setSelectedBatches(previous => ({ ...previous, [batch.batchId]: event.target.checked }))} aria-label={`Chọn lô ${batch.batchCode}`} /></td>
                    <td style={tdStyle}><strong>{batch.itemName}</strong><div style={mutedStyle}>{batch.batchCode} · HSD {batch.expiryDate.slice(0, 10)} · {batch.unit}</div></td>
                    <td style={tdStyle}>{batch.processingStatus}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>{toNumber(batch.remainingQuantity)}</td>
                    <td style={tdStyle}><NumericInput min="0" max={toNumber(batch.quantity)} value={physicalQuantities[batch.batchId] ?? ''} disabled={!selectedBatches[batch.batchId]} onChange={event => setPhysicalQuantities(previous => ({ ...previous, [batch.batchId]: event.target.value }))} style={{ ...inputStyle, width: 130 }} aria-label={`Số lượng thực tế lô ${batch.batchCode}`} /></td>
                  </tr>
                ))}
                {!isLoadingBatches && batches.length === 0 && <tr><td colSpan={5} style={emptyCell}>Không có lô trong chi nhánh để kiểm kê.</td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            {editingTicket && <button onClick={cancelEdit} disabled={isSaving} style={buttonStyle('#64748b', isSaving)}>Bỏ chỉnh sửa</button>}
            <button onClick={() => void createTicket()} disabled={isSaving || isLoadingBatches || selectedBatchCount === 0} style={{ ...buttonStyle('#00a884', isSaving || isLoadingBatches || selectedBatchCount === 0), marginLeft: editingTicket ? 8 : 0 }}>{isSaving ? 'Đang lưu...' : `Lưu nháp (${selectedBatchCount} lô)`}</button>
          </div>
        </section>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        {isHQMode ? (
          <select value={filterBranch} onChange={event => setFilterBranch(event.target.value)} style={inputStyle}>
            <option value="all">Tất cả kho / chi nhánh</option>
            {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </select>
        ) : <strong style={{ color: '#475569', fontSize: 13 }}>{storeName || 'Phiếu kiểm kê của chi nhánh'}</strong>}
        <input value={search} onChange={event => setSearch(event.target.value)} style={inputStyle} placeholder="Tìm mã phiếu, chi nhánh..." />
      </div>

      {isLoading ? <div style={emptyStyle}>Đang tải phiếu kiểm kê...</div> : filteredTickets.length === 0 ? <div style={emptyStyle}>Chưa có phiếu kiểm kê phù hợp.</div> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {filteredTickets.map(ticket => {
            const detail = ticketDetails[ticket.ticketId]
            return (
              <article key={ticket.ticketId} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '13px 14px' }}>
                  <button onClick={() => void toggleTicket(ticket)} style={ticketHeaderStyle}>
                    <span><strong>{ticket.ticketCode}</strong><span style={{ marginLeft: 9, color: '#64748b', fontWeight: 400 }}>{ticket.branchName} · {formatDateTime(ticket.auditTime)}</span></span>
                    <span style={statusStyle(ticket.processingStatus)}>{ticket.processingStatus === 'draft' ? 'Lưu nháp' : ticket.processingStatus === 'pending' ? 'Chờ chốt' : ticket.processingStatus === 'completed' ? 'Đã chốt' : ticket.processingStatus}</span>
                    <span style={{ color: '#64748b' }}>{ticket.detailCount ?? 0} lô{diffCount(ticket) === null ? '' : ` · ${diffCount(ticket)} lô lệch`}</span>
                  </button>
                  {(ticket.processingStatus === 'draft' || ticket.processingStatus === 'pending') && (
                    <div style={{ display: 'flex', gap: 7 }}>
                      {ticket.processingStatus === 'draft' && <button onClick={() => void editTicket(ticket)} disabled={savingTicketId !== null} style={buttonStyle('#0369a1', savingTicketId !== null)}>Tiếp tục sửa</button>}
                      <button onClick={() => void cancelTicket(ticket)} disabled={savingTicketId !== null} style={buttonStyle('#b91c1c', savingTicketId !== null)}>Hủy đợt</button>
                      <button onClick={() => void confirmTicket(ticket)} disabled={savingTicketId !== null} style={buttonStyle('#047857', savingTicketId !== null)}>{savingTicketId === ticket.ticketId ? 'Đang chốt...' : 'Chốt kiểm kê'}</button>
                    </div>
                  )}
                </div>
                {expandedTicketId === ticket.ticketId && (
                  <div style={{ padding: '0 14px 13px', borderTop: '1px solid #f1f5f9' }}>
                    {loadingTicketId === ticket.ticketId ? <div style={{ paddingTop: 12, color: '#64748b' }}>Đang tải chi tiết...</div> : (
                      <>
                        {ticket.note && <p style={{ margin: '10px 0', color: '#64748b', fontSize: 12 }}>{ticket.note}</p>}
                        {(detail?.details ?? []).map(item => (
                          <div key={item.detailId} style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, auto)', gap: 14, alignItems: 'center', padding: '7px 0', borderTop: '1px solid #f8fafc', fontSize: 12 }}>
                            <span><strong>{item.itemName}</strong><span style={{ color: '#94a3b8' }}> · {item.batchCode}</span></span>
                            <span>Sổ: {toNumber(item.bookQuantity)}</span>
                            <span>Thực tế: {item.physicalQuantity == null ? 'Chưa nhập' : toNumber(item.physicalQuantity)}</span>
                            <strong style={{ color: toNumber(item.differenceQuantity ?? 0) < 0 ? '#dc2626' : toNumber(item.differenceQuantity ?? 0) > 0 ? '#047857' : '#64748b' }}>Lệch: {item.differenceQuantity == null ? '—' : toNumber(item.differenceQuantity)}</strong>
                          </div>
                        ))}
                      </>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

const labelStyle = { display: 'grid', gap: 5, color: '#475569', fontSize: 12, fontWeight: 700 }
const inputStyle = { padding: '8px 9px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', fontSize: 12, color: '#334155' }
const thStyle = { padding: '9px 10px', whiteSpace: 'nowrap' as const }
const tdStyle = { padding: '8px 10px', verticalAlign: 'middle' as const, color: '#334155' }
const mutedStyle = { marginTop: 3, color: '#94a3b8', fontSize: 10.5 }
const emptyCell = { padding: 24, textAlign: 'center' as const, color: '#64748b' }
const emptyStyle = { padding: 28, textAlign: 'center' as const, color: '#64748b', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8 }
const cardStyle = { border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff', overflow: 'hidden' }
const ticketHeaderStyle = { flex: 1, minWidth: 250, display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' as const, alignItems: 'center', border: 0, padding: 0, background: 'transparent', textAlign: 'left' as const, fontSize: 12.5, cursor: 'pointer' }

function buttonStyle(color: string, disabled: boolean) {
  return { padding: '8px 13px', border: 0, borderRadius: 6, background: disabled ? '#cbd5e1' : color, color: '#fff', fontSize: 12, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer' }
}

function statusStyle(status: string) {
  const pending = status === 'pending' || status === 'draft'
  const cancelled = status === 'cancelled'
  return { padding: '3px 8px', borderRadius: 999, background: pending ? '#fef3c7' : cancelled ? '#f1f5f9' : '#dcfce7', color: pending ? '#92400e' : cancelled ? '#64748b' : '#15803d', fontSize: 11, fontWeight: 700 }
}

function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return <div role="alert" style={{ marginBottom: 14, padding: '10px 13px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>{message}<button onClick={onClose} style={{ float: 'right', border: 0, background: 'transparent', color: '#991b1b', cursor: 'pointer' }}>Đóng</button></div>
}
