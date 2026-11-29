import { useEffect, useMemo, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { counterInventory } from '../lib/api'
import type {
  CounterAuditTicket,
  CounterInventoryBatchRecord,
} from '../lib/api/counterInventory'

function toNumber(value: number | string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

export default function CounterInventoryAudit({
  branchId,
  branchName,
}: {
  branchId: number
  branchName: string
}) {
  const [batches, setBatches] = useState<CounterInventoryBatchRecord[]>([])
  const [tickets, setTickets] = useState<CounterAuditTicket[]>([])
  const [selected, setSelected] = useState<Record<number, boolean>>({})
  const [physicalQuantities, setPhysicalQuantities] = useState<Record<number, string>>({})
  const [ticketDetails, setTicketDetails] = useState<Record<number, CounterAuditTicket>>({})
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingTicket, setEditingTicket] = useState<CounterAuditTicket | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const activeBatches = batches.filter(batch => batch.status !== 'DISPOSED')
  const selectedIds = Object.entries(selected)
    .filter(([, isSelected]) => isSelected)
    .map(([id]) => Number(id))
  const filteredTickets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi')
    return tickets.filter(ticket => !query
      || `${ticket.ticketCode} ${ticket.note ?? ''}`.toLocaleLowerCase('vi').includes(query))
  }, [tickets, search])

  const reload = async () => {
    const [batchRows, ticketRows] = await Promise.all([
      counterInventory.findBatches(branchId),
      counterInventory.findAuditTickets(branchId),
    ])
    setBatches(batchRows)
    setTickets(ticketRows)
    setSelected({})
    setPhysicalQuantities(Object.fromEntries(
      batchRows.map(batch => [batch.counterId, String(toNumber(batch.remainingQuantity))]),
    ))
  }

  useEffect(() => {
    let active = true
    Promise.all([
      counterInventory.findBatches(branchId),
      counterInventory.findAuditTickets(branchId),
    ])
      .then(([batchRows, ticketRows]) => {
        if (!active) return
        setBatches(batchRows)
        setTickets(ticketRows)
        setSelected({})
        setPhysicalQuantities(Object.fromEntries(
          batchRows.map(batch => [batch.counterId, String(toNumber(batch.remainingQuantity))]),
        ))
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu kiểm kê kho quầy.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [branchId, editingTicket])

  const createTicket = async () => {
    setError('')
    setSuccess('')
    if (selectedIds.length === 0) {
      setError('Chọn ít nhất một lô để kiểm kê.')
      return
    }
    const details: Array<{ counterId: number; physicalQuantity?: number }> = activeBatches.flatMap(batch => {
      if (!selected[batch.counterId]) return []
      const rawQuantity = physicalQuantities[batch.counterId]?.trim() ?? ''
      if (!rawQuantity) return [{ counterId: batch.counterId }]
      return [{ counterId: batch.counterId, physicalQuantity: Number(rawQuantity) }]
    })
    if (details.some(detail => {
      const batch = activeBatches.find(item => item.counterId === detail.counterId)
      return !batch || (detail.physicalQuantity !== undefined
        && (!Number.isFinite(detail.physicalQuantity)
          || detail.physicalQuantity < 0
          || detail.physicalQuantity > toNumber(batch.exportedQuantity)))
    })) {
      setError('Số lượng thực tế phải hợp lệ và không vượt quá số lượng đã cấp ra quầy.')
      return
    }

    setSaving(true)
    try {
      const input = {
        branchId,
        note: note.trim() || undefined,
        details,
      }
      const ticket = editingTicket
        ? await counterInventory.updateAuditTicket(editingTicket.ticketId, input)
        : await counterInventory.createAuditTicket(input)
      setEditingTicket(null)
      setShowForm(false)
      setSelected({})
      setNote('')
      setSuccess(`Đã lưu bản nháp ${ticket.ticketCode}.`)
      await reload()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tạo được phiếu kiểm kê.')
    } finally {
      setSaving(false)
    }
  }

  const editTicket = async (ticket: CounterAuditTicket) => {
    setSaving(true)
    setError('')
    try {
      const detail = await counterInventory.getAuditTicket(ticket.ticketId)
      setEditingTicket(detail)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
      setNote(detail.note ?? '')
      setShowForm(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được bản nháp kiểm kê.')
    } finally {
      setSaving(false)
    }
  }

  const cancelEdit = () => {
    setEditingTicket(null)
    setSelected({})
    setNote('')
    setShowForm(false)
  }

  const confirmTicket = async (ticket: CounterAuditTicket) => {
    if (!window.confirm(`Chốt phiếu ${ticket.ticketCode}? Tồn quầy sẽ được cập nhật theo số lượng thực tế.`)) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await counterInventory.confirmAuditTicket(ticket.ticketId)
      setSuccess(`Đã chốt phiếu ${ticket.ticketCode} và cập nhật tồn kho quầy.`)
      await reload()
      setTicketDetails(previous => {
        const next = { ...previous }
        delete next[ticket.ticketId]
        return next
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không chốt được phiếu kiểm kê.')
    } finally {
      setSaving(false)
    }
  }

  const cancelTicket = async (ticket: CounterAuditTicket) => {
    if (!window.confirm(`Hủy phiếu kiểm kê ${ticket.ticketCode}?`)) return
    setSaving(true)
    setError('')
    setSuccess('')
    try {
      await counterInventory.cancelAuditTicket(ticket.ticketId)
      setSuccess(`Đã hủy phiếu ${ticket.ticketCode}.`)
      await reload()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không hủy được phiếu kiểm kê.')
    } finally {
      setSaving(false)
    }
  }

  const toggleTicket = async (ticket: CounterAuditTicket) => {
    if (expandedTicketId === ticket.ticketId) {
      setExpandedTicketId(null)
      return
    }
    setExpandedTicketId(ticket.ticketId)
    if (ticketDetails[ticket.ticketId]) return
    try {
      const detail = await counterInventory.getAuditTicket(ticket.ticketId)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết phiếu.')
    }
  }

  return (
    <div style={{ padding: '22px 28px', width: '100%', boxSizing: 'border-box', color: '#1f2937' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 17 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>Kiểm kê kho quầy</h1>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>
            Đối chiếu và cập nhật tồn quầy riêng tại {branchName}.
          </p>
        </div>
        <button type="button" onClick={() => { setError(''); setEditingTicket(null); setShowForm(value => !value) }}
          disabled={loading || activeBatches.length === 0}
          style={buttonStyle('#00a884', loading || activeBatches.length === 0)}>
          {showForm ? 'Đóng biểu mẫu' : '+ Tạo phiếu kiểm kê'}
        </button>
      </header>

      {error && <div role="alert" style={messageStyle('#fef2f2', '#b91c1c')}>{error}</div>}
      {success && <div role="status" style={messageStyle('#ecfdf5', '#047857')}>{success}</div>}

      {showForm && (
        <section style={{ marginBottom: 18, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9, padding: 17 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>{editingTicket ? `Tiếp tục ${editingTicket.ticketCode}` : `Tạo phiếu kiểm kê · ${branchName}`}</h2>
          <label style={{ display: 'grid', gap: 5, maxWidth: 520, marginBottom: 12, color: '#475569', fontSize: 12, fontWeight: 700 }}>
            Ghi chú
            <input value={note} onChange={event => setNote(event.target.value)} style={inputStyle} placeholder="Ví dụ: kiểm kê cuối ca" />
          </label>
          <div style={{ maxHeight: 390, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: 7 }}>
            <table style={{ width: '100%', minWidth: 700, borderCollapse: 'collapse', fontSize: 12 }}>
              <thead><tr style={{ position: 'sticky', top: 0, background: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                <th style={thStyle}>Chọn</th><th style={thStyle}>Lô quầy</th><th style={{ ...thStyle, textAlign: 'right' }}>Tồn sổ</th><th style={thStyle}>Thực tế</th>
              </tr></thead>
              <tbody>
                {activeBatches.map(batch => (
                  <tr key={batch.counterId} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={tdStyle}>
                      <input type="checkbox" checked={Boolean(selected[batch.counterId])}
                        onChange={event => setSelected(previous => ({ ...previous, [batch.counterId]: event.target.checked }))}
                        aria-label={`Chọn lô ${batch.batchCode}`} />
                    </td>
                    <td style={tdStyle}>
                      <strong>{batch.itemName}</strong>
                      <div style={mutedStyle}>{batch.batchCode} · HSD {batch.expiryDate.slice(0, 10)} · {batch.unit}</div>
                    </td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>{toNumber(batch.remainingQuantity)}</td>
                    <td style={tdStyle}>
                      <NumericInput min="0" max={toNumber(batch.exportedQuantity)}
                        value={physicalQuantities[batch.counterId] ?? ''}
                        disabled={!selected[batch.counterId]}
                        onChange={event => setPhysicalQuantities(previous => ({ ...previous, [batch.counterId]: event.target.value }))}
                        style={{ ...inputStyle, width: 130 }}
                        aria-label={`Số lượng thực tế lô ${batch.batchCode}`} />
                    </td>
                  </tr>
                ))}
                {activeBatches.length === 0 && <tr><td colSpan={4} style={emptyCell}>Không có lô quầy có thể kiểm kê.</td></tr>}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            {editingTicket && <button type="button" onClick={cancelEdit} disabled={saving} style={buttonStyle('#64748b', saving)}>Bỏ chỉnh sửa</button>}
            <button type="button" onClick={() => void createTicket()} disabled={saving || selectedIds.length === 0}
              style={buttonStyle('#00a884', saving || selectedIds.length === 0)}>
              {saving ? 'Đang lưu...' : `Lưu nháp (${selectedIds.length} lô)`}
            </button>
          </div>
        </section>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        <strong style={{ color: '#475569', fontSize: 13 }}>{branchName}</strong>
        <input value={search} onChange={event => setSearch(event.target.value)} style={inputStyle} placeholder="Tìm mã phiếu, ghi chú..." />
      </div>

      {loading ? <div style={emptyStyle}>Đang tải phiếu kiểm kê...</div>
        : filteredTickets.length === 0 ? <div style={emptyStyle}>Chưa có phiếu kiểm kê kho quầy.</div>
          : <div style={{ display: 'grid', gap: 8 }}>
            {filteredTickets.map(ticket => {
              const details = ticketDetails[ticket.ticketId]?.details ?? []
              return (
                <article key={ticket.ticketId} style={cardStyle}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '13px 14px' }}>
                    <button type="button" onClick={() => void toggleTicket(ticket)} style={ticketHeaderStyle}>
                      <span>
                        <strong>{ticket.ticketCode}</strong>
                        <span style={{ marginLeft: 9, color: '#64748b', fontWeight: 400 }}>{formatDateTime(ticket.auditTime)}</span>
                      </span>
                      <span style={statusStyle(ticket.processingStatus)}>
                        {ticket.processingStatus === 'draft' ? 'Lưu nháp' : ticket.processingStatus === 'pending' ? 'Chờ chốt' : ticket.processingStatus === 'completed' ? 'Đã chốt' : 'Đã hủy'}
                      </span>
                      <span style={{ color: '#64748b' }}>{ticket.detailCount ?? 0} lô</span>
                    </button>
                    {(ticket.processingStatus === 'draft' || ticket.processingStatus === 'pending') && (
                      <div style={{ display: 'flex', gap: 7 }}>
                        {ticket.processingStatus === 'draft' && <button type="button" onClick={() => void editTicket(ticket)} disabled={saving} style={buttonStyle('#0369a1', saving)}>Tiếp tục sửa</button>}
                        <button type="button" onClick={() => void cancelTicket(ticket)} disabled={saving} style={buttonStyle('#b91c1c', saving)}>Hủy phiếu</button>
                        <button type="button" onClick={() => void confirmTicket(ticket)} disabled={saving} style={buttonStyle('#047857', saving)}>Chốt kiểm kê</button>
                      </div>
                    )}
                  </div>
                  {expandedTicketId === ticket.ticketId && (
                    <div style={{ padding: '0 14px 13px', borderTop: '1px solid #f1f5f9' }}>
                      {ticket.note && <p style={{ margin: '10px 0', color: '#64748b', fontSize: 12 }}>{ticket.note}</p>}
                      {details.map(detail => (
                        <div key={detail.detailId} style={{ display: 'grid', gridTemplateColumns: '1fr repeat(3, auto)', gap: 14, alignItems: 'center', padding: '7px 0', borderTop: '1px solid #f8fafc', fontSize: 12 }}>
                          <span><strong>{detail.itemName}</strong><span style={{ color: '#94a3b8' }}> · {detail.batchCode}</span></span>
                          <span>Sổ: {toNumber(detail.bookQuantity)}</span>
                          <span>Thực tế: {detail.physicalQuantity == null ? 'Chưa nhập' : toNumber(detail.physicalQuantity)}</span>
                          <strong style={{ color: toNumber(detail.differenceQuantity ?? 0) < 0 ? '#dc2626' : toNumber(detail.differenceQuantity ?? 0) > 0 ? '#047857' : '#64748b' }}>
                            Lệch: {detail.differenceQuantity == null ? '—' : toNumber(detail.differenceQuantity)} {detail.unit}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              )
            })}
          </div>}
    </div>
  )
}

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

function messageStyle(background: string, color: string) {
  return { marginBottom: 12, padding: '10px 13px', borderRadius: 7, background, color, fontSize: 13 }
}

function statusStyle(status: string) {
  const pending = status === 'pending' || status === 'draft' || status === 'draft'
  const cancelled = status === 'cancelled'
  return {
    padding: '3px 8px',
    borderRadius: 999,
    background: pending ? '#fef3c7' : cancelled ? '#f1f5f9' : '#dcfce7',
    color: pending ? '#92400e' : cancelled ? '#64748b' : '#15803d',
    fontSize: 11,
    fontWeight: 700,
  }
}
