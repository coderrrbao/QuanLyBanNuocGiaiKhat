import { useEffect, useMemo, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { useToast } from '../components/ToastProvider'
import { branch as branchApi, inventory as inventoryApi, inventoryTickets } from '../lib/api'
import type { Store } from '../data/mockData'
import type { InventoryBatchRecord } from '../lib/api/inventory'
import type { DisposalTicket } from '../lib/api/inventoryTickets'

const reasons = [
  'Hết hạn sử dụng',
  'Hư hỏng / đổ vỡ',
  'Hao hụt / thất thoát',
  'Lý do khác',
]

function toNumber(value: number | string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatCurrency(value: number | string) {
  return `${toNumber(value).toLocaleString('vi-VN')}₫`
}

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

export default function Disposal({ currentStoreId = 2, currentStoreName = '', isHQMode = false }: {
  currentStoreId?: number
  currentStoreName?: string
  isHQMode?: boolean
}) {
  const showToast = useToast()
  const [branches, setBranches] = useState<Store[]>([])
  const [tickets, setTickets] = useState<DisposalTicket[]>([])
  const [batches, setBatches] = useState<InventoryBatchRecord[]>([])
  const [targetBranchId, setTargetBranchId] = useState('')
  const [filterBranch, setFilterBranch] = useState(isHQMode ? 'all' : String(currentStoreId))
  const [reason, setReason] = useState(reasons[0])
  const [note, setNote] = useState('')
  const [quantities, setQuantities] = useState<Record<number, string>>({})
  const [search, setSearch] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null)
  const [ticketDetails, setTicketDetails] = useState<Record<number, DisposalTicket>>({})
  const [loadingTicketId, setLoadingTicketId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingBatches, setIsLoadingBatches] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const activeBranches = branches.filter(branch => branch.status === 'active')
  const selectedDetails = batches.flatMap(batch => {
    const rawQuantity = quantities[batch.batchId]
    if (!rawQuantity?.trim()) return []
    const quantity = Number(rawQuantity)
    return Number.isFinite(quantity) && quantity > 0 ? [{ batchId: batch.batchId, quantity }] : []
  })
  const filteredTickets = useMemo(() => tickets.filter(ticket => {
    const matchesBranch = filterBranch === 'all' || ticket.branchId === Number(filterBranch)
    const query = search.trim().toLocaleLowerCase('vi')
    const matchesSearch = !query || `${ticket.ticketCode} ${ticket.branchName} ${ticket.reason}`.toLocaleLowerCase('vi').includes(query)
    return matchesBranch && matchesSearch
  }), [tickets, filterBranch, search])

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [branchResult, disposalRecords] = await Promise.all([
          branchApi.findAll({ limit: 1000 }),
          inventoryTickets.findDisposalTickets(isHQMode ? undefined : currentStoreId),
        ])
        const branchRecords = branchResult.data.filter(branch => branch.status === 'active')
        const defaultBranch = isHQMode
          ? branchRecords.find(branch => branch.type === 'warehouse')
          : branchRecords.find(branch => branch.id === currentStoreId)
        if (!defaultBranch) throw new Error('Không tìm thấy chi nhánh đang hoạt động để lập phiếu hủy.')
        if (!active) return
        setBranches(branchRecords)
        setTickets(disposalRecords)
        setTargetBranchId(String(defaultBranch.id))
        if (!isHQMode) setFilterBranch(String(defaultBranch.id))
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu hủy kho.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [currentStoreId, isHQMode])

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
          setBatches(records.filter(batch =>
            ['active', 'expired'].includes(batch.processingStatus) && toNumber(batch.remainingQuantity) > 0,
          ))
          setQuantities({})
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được tồn lô để hủy.')
      })
      .finally(() => {
        if (active) setIsLoadingBatches(false)
      })
    return () => { active = false }
  }, [targetBranchId])

  const reloadTickets = async () => {
    try {
      setTickets(await inventoryTickets.findDisposalTickets(isHQMode ? undefined : currentStoreId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được phiếu hủy.')
    }
  }

  const createTicket = async () => {
    const branchId = Number(targetBranchId)
    if (!Number.isInteger(branchId) || !reason.trim()) {
      setError('Chọn chi nhánh và nhập lý do hủy kho.')
      return
    }
    if (selectedDetails.length === 0) {
      setError('Chọn ít nhất một lô và số lượng cần hủy.')
      return
    }
    const overstock = batches.some(batch => {
      const rawQuantity = quantities[batch.batchId]
      if (!rawQuantity?.trim()) return false
      const quantity = Number(rawQuantity)
      return !Number.isFinite(quantity) || quantity <= 0 || quantity > toNumber(batch.remainingQuantity)
    })
    if (overstock) {
      setError('Số lượng hủy vượt quá tồn khả dụng của lô.')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      const ticket = await inventoryTickets.createDisposalTicket({
        branchId,
        reason: reason.trim(),
        note: note.trim(),
        details: selectedDetails,
      })
      setShowCreateForm(false)
      setNote('')
      setQuantities({})
      await Promise.all([reloadTickets(), reloadBatches()])
      showToast(`Đã tạo phiếu hủy ${ticket.ticketCode}.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tạo được phiếu hủy kho.')
    } finally {
      setIsSaving(false)
    }
  }

  const reloadBatches = async () => {
    if (!targetBranchId) return
    setIsLoadingBatches(true)
    try {
      const records = await inventoryApi.findBatches(Number(targetBranchId))
      setBatches(records.filter(batch =>
        ['active', 'expired'].includes(batch.processingStatus) && toNumber(batch.remainingQuantity) > 0,
      ))
      setQuantities({})
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được tồn kho.')
    } finally {
      setIsLoadingBatches(false)
    }
  }

  const toggleTicket = async (ticket: DisposalTicket) => {
    if (expandedTicketId === ticket.ticketId) {
      setExpandedTicketId(null)
      return
    }
    setExpandedTicketId(ticket.ticketId)
    if (ticketDetails[ticket.ticketId]) return
    setLoadingTicketId(ticket.ticketId)
    setError('')
    try {
      const detail = await inventoryTickets.getDisposalTicket(ticket.ticketId)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết phiếu hủy.')
    } finally {
      setLoadingTicketId(null)
    }
  }

  const approveTicket = async (ticket: DisposalTicket) => {
    if (!window.confirm(`Duyệt phiếu ${ticket.ticketCode} và trừ tồn kho?`)) return
    setIsSaving(true)
    setError('')
    try {
      const approved = await inventoryTickets.approveDisposalTicket(ticket.ticketId)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: approved }))
      await Promise.all([
        reloadTickets(),
        ticket.inventoryScope === 'BRANCH' ? reloadBatches() : Promise.resolve(),
      ])
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không duyệt được phiếu hao hụt.')
    } finally {
      setIsSaving(false)
    }
  }

  const cancelTicket = async (ticket: DisposalTicket) => {
    if (!window.confirm(`Hủy phiếu ${ticket.ticketCode}? Phiếu đang chờ duyệt nên chưa trừ tồn kho.`)) return
    setIsSaving(true)
    setError('')
    try {
      await inventoryTickets.cancelDisposalTicket(ticket.ticketId)
      setTicketDetails(previous => {
        const next = { ...previous }
        delete next[ticket.ticketId]
        return next
      })
      await reloadTickets()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không hủy được phiếu hao hụt.')
    } finally {
      setIsSaving(false)
    }
  }

  const completedTickets = filteredTickets.filter(ticket => ticket.processingStatus === 'completed')
  const lossValue = completedTickets.reduce((sum, ticket) => sum + toNumber(ticket.totalAmount), 0)
  const totalItems = completedTickets.reduce((sum, ticket) => sum + (ticket.detailCount ?? 0), 0)

  return (
    <div style={{ padding: '22px 28px', width: '100%', boxSizing: 'border-box', overflowY: 'auto', color: '#1f2937' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 17 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>{isHQMode ? 'Hủy kho & hao hụt' : 'Báo hủy kho & đổ vỡ'}</h1>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>{isHQMode ? 'Ghi nhận lô hư hỏng, hết hạn và điều chỉnh tồn theo phiếu hủy.' : `Ghi nhận hàng hủy tại ${currentStoreName || 'chi nhánh'}.`}</p>
        </div>
        <button onClick={() => { setError(''); setShowCreateForm(value => !value) }} disabled={isLoading || batches.length === 0} style={buttonStyle('#dc2626', isLoading || batches.length === 0)}>
          {showCreateForm ? 'Đóng biểu mẫu' : '+ Lập phiếu hủy'}
        </button>
      </header>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      {showCreateForm && (
        <section style={{ marginBottom: 18, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9, padding: 17 }}>
          <h2 style={{ margin: '0 0 12px', fontSize: 16 }}>Thông tin phiếu hủy</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 13 }}>
            {isHQMode ? (
              <label style={labelStyle}>Chi nhánh / kho
                <select value={targetBranchId} onChange={event => setTargetBranchId(event.target.value)} style={inputStyle}>
                  {activeBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>)}
                </select>
              </label>
            ) : <div style={fieldStyle}><span style={fieldLabel}>Chi nhánh</span><strong>{currentStoreName || activeBranches.find(branch => branch.id === Number(targetBranchId))?.name}</strong></div>}
            <label style={labelStyle}>Lý do *
              <select value={reason} onChange={event => setReason(event.target.value)} style={inputStyle}>
                {reasons.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <label style={labelStyle}>Ghi chú
              <input value={note} onChange={event => setNote(event.target.value)} style={inputStyle} placeholder="Thông tin bổ sung" />
            </label>
          </div>
          <div style={{ maxHeight: 350, overflow: 'auto', border: '1px solid #e2e8f0', borderRadius: 7 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 700, fontSize: 12 }}>
              <thead><tr style={{ position: 'sticky', top: 0, background: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                <th style={thStyle}>Lô / mặt hàng</th><th style={thStyle}>Hạn dùng</th><th style={{ ...thStyle, textAlign: 'right' }}>Tồn</th><th style={thStyle}>Số lượng hủy</th>
              </tr></thead>
              <tbody>
                {isLoadingBatches ? <tr><td colSpan={4} style={emptyCell}>Đang tải lô hàng...</td></tr> : batches.length === 0 ? <tr><td colSpan={4} style={emptyCell}>Không có lô còn tồn để hủy.</td></tr> : batches.map(batch => (
                  <tr key={batch.batchId} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={tdStyle}><strong>{batch.itemName}</strong><div style={mutedStyle}>{batch.batchCode} · {batch.unit}</div></td>
                    <td style={tdStyle}>{batch.expiryDate.slice(0, 10)}</td>
                    <td style={{ ...tdStyle, textAlign: 'right' }}>{toNumber(batch.remainingQuantity)}</td>
                    <td style={tdStyle}><NumericInput min="0" max={toNumber(batch.remainingQuantity)} value={quantities[batch.batchId] ?? ''} onChange={event => setQuantities(previous => ({ ...previous, [batch.batchId]: event.target.value }))} style={{ ...inputStyle, width: 130 }} aria-label={`Số lượng hủy lô ${batch.batchCode}`} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <button onClick={() => void createTicket()} disabled={isSaving || isLoadingBatches || selectedDetails.length === 0} style={buttonStyle('#dc2626', isSaving || isLoadingBatches || selectedDetails.length === 0)}>{isSaving ? 'Đang lưu...' : `Tạo phiếu hủy (${selectedDetails.length} lô)`}</button>
          </div>
        </section>
      )}

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 14 }}>
        <StatCard label="Số phiếu" value={`${filteredTickets.length}`} />
        <StatCard label="Số dòng hàng" value={`${totalItems}`} />
        <StatCard label="Tổng giá trị hủy" value={formatCurrency(lossValue)} />
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        {isHQMode ? (
          <select value={filterBranch} onChange={event => setFilterBranch(event.target.value)} style={inputStyle}>
            <option value="all">Tất cả chi nhánh</option>
            {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
          </select>
        ) : <strong style={{ color: '#475569', fontSize: 13 }}>{currentStoreName || 'Phiếu hủy của chi nhánh'}</strong>}
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm mã phiếu, lý do..." style={inputStyle} />
      </div>

      {isLoading ? <div style={emptyStyle}>Đang tải phiếu hủy...</div> : filteredTickets.length === 0 ? <div style={emptyStyle}>Không có phiếu hủy phù hợp.</div> : (
        <div style={{ display: 'grid', gap: 8 }}>
          {filteredTickets.map(ticket => {
            const detail = ticketDetails[ticket.ticketId]
            return (
              <article key={ticket.ticketId} style={cardStyle}>
                <button onClick={() => void toggleTicket(ticket)} style={ticketHeaderStyle}>
                  <span><strong>{ticket.ticketCode}</strong><span style={{ marginLeft: 9, color: '#64748b', fontWeight: 400 }}>{ticket.branchName} · {formatDateTime(ticket.disposalTime)}</span></span>
                  <span style={{ display: 'flex', gap: 12, color: '#475569' }}><span>{ticket.reason}</span><strong>{formatCurrency(ticket.totalAmount)}</strong></span>
                </button>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '0 14px 10px' }}>
                  <span style={{ color: ticket.processingStatus === 'pending' ? '#b45309' : ticket.processingStatus === 'completed' ? '#047857' : '#64748b', fontSize: 11, fontWeight: 700 }}>
                    {ticket.processingStatus === 'pending' ? 'Chờ duyệt' : ticket.processingStatus === 'completed' ? 'Đã duyệt' : ticket.processingStatus === 'cancelled' ? 'Đã hủy' : ticket.processingStatus}
                  </span>
                  {ticket.processingStatus === 'pending' && (
                    <div style={{ display: 'flex', gap: 7 }}>
                      <button onClick={() => void cancelTicket(ticket)} disabled={isSaving} style={buttonStyle('#b91c1c', isSaving)}>
                        Hủy phiếu
                      </button>
                      <button onClick={() => void approveTicket(ticket)} disabled={isSaving} style={buttonStyle('#059669', isSaving)}>
                        Duyệt & trừ tồn
                      </button>
                    </div>
                  )}
                </div>
                {expandedTicketId === ticket.ticketId && (
                  <div style={{ padding: '0 14px 13px', borderTop: '1px solid #f1f5f9' }}>
                    {loadingTicketId === ticket.ticketId ? <div style={{ paddingTop: 12, color: '#64748b' }}>Đang tải chi tiết...</div> : (
                      <>
                        {ticket.note && <p style={{ margin: '10px 0', color: '#64748b', fontSize: 12 }}>{ticket.note}</p>}
                        {(detail?.details ?? []).map(item => (
                          <div key={item.detailId} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderTop: '1px solid #f8fafc', fontSize: 12 }}>
                            <span><strong>{item.itemName}</strong><span style={{ color: '#94a3b8' }}> · {item.batchCode}</span></span>
                            <span>{toNumber(item.quantity)} {item.unit}</span>
                            <strong>{formatCurrency(item.totalCost)}</strong>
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
const ticketHeaderStyle = { width: '100%', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' as const, border: 0, padding: '13px 14px', background: '#fff', textAlign: 'left' as const, fontSize: 12.5, cursor: 'pointer' }
const fieldStyle = { display: 'grid', gap: 5, alignContent: 'start', color: '#334155', fontSize: 12 }
const fieldLabel = { color: '#475569', fontWeight: 700 }

function buttonStyle(color: string, disabled: boolean) {
  return { padding: '8px 13px', border: 0, borderRadius: 6, background: disabled ? '#cbd5e1' : color, color: '#fff', fontSize: 12, fontWeight: 700, cursor: disabled ? 'not-allowed' : 'pointer' }
}

function StatCard({ label, value }: { label: string; value: string }) {
  return <div style={{ padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff' }}><div style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{label}</div><div style={{ marginTop: 4, color: '#0f172a', fontSize: 18, fontWeight: 800 }}>{value}</div></div>
}

function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return <div role="alert" style={{ marginBottom: 14, padding: '10px 13px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>{message}<button onClick={onClose} style={{ float: 'right', border: 0, background: 'transparent', color: '#991b1b', cursor: 'pointer' }}>Đóng</button></div>
}
