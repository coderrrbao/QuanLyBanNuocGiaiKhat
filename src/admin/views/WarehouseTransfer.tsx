import { useEffect, useMemo, useState } from 'react'
import { useToast } from '../components/ToastProvider'
import { branch as branchApi, inventory as inventoryApi, inventoryTransfer as transferApi } from '../lib/api'
import type { Store } from '../data/mockData'
import type { InventoryBatchRecord, InventoryTransferStatus, InventoryTransferTicket } from '../lib/api'

const transferStatus: Record<InventoryTransferStatus, { label: string; color: string; background: string }> = {
  pending: { label: 'Chờ xuất kho', color: '#92400e', background: '#fef3c7' },
  inTransit: { label: 'Đang vận chuyển', color: '#1d4ed8', background: '#dbeafe' },
  completed: { label: 'Đã nhận hàng', color: '#15803d', background: '#dcfce7' },
  cancelled: { label: 'Đã hủy', color: '#b91c1c', background: '#fee2e2' },
}

function toNumber(value: number | string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatDateTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

function isTransferableBatch(batch: InventoryBatchRecord) {
  const today = new Date()
  const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return batch.processingStatus === 'active'
    && toNumber(batch.remainingQuantity) > 0
    && batch.expiryDate.slice(0, 10) >= todayValue
}

export default function WarehouseTransfer() {
  const showToast = useToast()
  const [branches, setBranches] = useState<Store[]>([])
  const [tickets, setTickets] = useState<InventoryTransferTicket[]>([])
  const [sourceBranchId, setSourceBranchId] = useState('')
  const [destinationBranchId, setDestinationBranchId] = useState('')
  const [availableBatches, setAvailableBatches] = useState<InventoryBatchRecord[]>([])
  const [quantities, setQuantities] = useState<Record<number, string>>({})
  const [note, setNote] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | InventoryTransferStatus>('all')
  const [search, setSearch] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingTicket, setEditingTicket] = useState<Awaited<ReturnType<typeof transferApi.getTicket>> | null>(null)
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null)
  const [ticketDetails, setTicketDetails] = useState<Record<number, Awaited<ReturnType<typeof transferApi.getTicket>>>>({})
  const [loadingTicketId, setLoadingTicketId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingBatches, setIsLoadingBatches] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const sourceBranches = useMemo(() => branches.filter(branch => branch.type === 'warehouse'), [branches])
  const destinationBranches = useMemo(() => branches.filter(branch => branch.type === 'retail'), [branches])
  const selectedDetails = availableBatches.flatMap(batch => {
    const rawQuantity = quantities[batch.batchId]
    if (!rawQuantity?.trim()) return []
    const quantity = Number(rawQuantity)
    return Number.isFinite(quantity) && quantity > 0 ? [{ batchId: batch.batchId, quantity }] : []
  })
  const filteredTickets = tickets.filter(ticket => {
    const matchesStatus = statusFilter === 'all' || ticket.transferStatus === statusFilter
    const query = search.trim().toLocaleLowerCase('vi')
    const matchesSearch = !query || `${ticket.transferCode} ${ticket.fromBranchName} ${ticket.toBranchName}`.toLocaleLowerCase('vi').includes(query)
    return matchesStatus && matchesSearch
  })

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [branchResult, transferRecords] = await Promise.all([
          branchApi.findAll({ limit: 1000 }),
          transferApi.findTickets(),
        ])
        const activeBranches = branchResult.data.filter(branch => branch.status === 'active')
        const warehouses = activeBranches.filter(branch => branch.type === 'warehouse')
        const retailBranches = activeBranches.filter(branch => branch.type === 'retail')
        if (warehouses.length === 0) throw new Error('Không tìm thấy kho trung tâm đang hoạt động.')
        if (retailBranches.length === 0) throw new Error('Không tìm thấy chi nhánh đang hoạt động để nhận hàng.')
        if (!active) return
        setBranches(activeBranches)
        setSourceBranchId(String(warehouses[0].id))
        setDestinationBranchId(String(retailBranches[0].id))
        setTickets(transferRecords)
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu điều chuyển kho.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!sourceBranchId) {
      setAvailableBatches([])
      return
    }
    let active = true
    setIsLoadingBatches(true)
    inventoryApi.findBatches(Number(sourceBranchId))
      .then(records => {
        if (active) {
          setAvailableBatches(records.filter(isTransferableBatch))
          if (editingTicket?.fromBranchId === Number(sourceBranchId)) {
            setQuantities(Object.fromEntries(editingTicket.details.map(detail => [detail.batchId, String(detail.quantity)])))
          } else {
            setQuantities({})
          }
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được các lô hàng có thể điều chuyển.')
      })
      .finally(() => {
        if (active) setIsLoadingBatches(false)
      })
    return () => { active = false }
  }, [sourceBranchId, editingTicket])

  const reloadTickets = async () => {
    try {
      setTickets(await transferApi.findTickets())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được danh sách phiếu điều chuyển.')
    }
  }

  const reloadBatches = async () => {
    if (!sourceBranchId) return
    setIsLoadingBatches(true)
    try {
      const records = await inventoryApi.findBatches(Number(sourceBranchId))
      setAvailableBatches(records.filter(isTransferableBatch))
      setQuantities({})
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được tồn kho nguồn.')
    } finally {
      setIsLoadingBatches(false)
    }
  }

  const toggleTicket = async (ticketId: number) => {
    if (expandedTicketId === ticketId) {
      setExpandedTicketId(null)
      return
    }
    setExpandedTicketId(ticketId)
    if (ticketDetails[ticketId]) return

    setLoadingTicketId(ticketId)
    setError('')
    try {
      const detail = await transferApi.getTicket(ticketId)
      setTicketDetails(previous => ({ ...previous, [ticketId]: detail }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết phiếu điều chuyển.')
    } finally {
      setLoadingTicketId(null)
    }
  }

  const createTicket = async () => {
    const fromBranchId = Number(sourceBranchId)
    const toBranchId = Number(destinationBranchId)
    if (!Number.isInteger(fromBranchId) || !Number.isInteger(toBranchId) || fromBranchId === toBranchId) {
      setError('Vui lòng chọn kho xuất và chi nhánh nhận khác nhau.')
      return
    }
    if (selectedDetails.length === 0) {
      setError('Chọn ít nhất một lô hàng và nhập số lượng điều chuyển.')
      return
    }
    const invalidQuantity = availableBatches.some(batch => {
      const rawQuantity = quantities[batch.batchId]
      if (!rawQuantity?.trim()) return false
      const quantity = Number(rawQuantity)
      return !Number.isFinite(quantity) || quantity <= 0 || quantity > toNumber(batch.remainingQuantity)
    })
    if (invalidQuantity) {
      setError('Số lượng điều chuyển vượt quá tồn khả dụng của lô.')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      const input = {
        fromBranchId,
        toBranchId,
        ...(note.trim() ? { note: note.trim() } : {}),
        details: selectedDetails,
      }
      if (editingTicket) {
        await transferApi.updateTicket(editingTicket.transferId, input)
      } else {
        await transferApi.createTicket(input)
      }
      setShowCreateForm(false)
      setEditingTicket(null)
      setNote('')
      setQuantities({})
      await Promise.all([reloadTickets(), reloadBatches()])
      showToast(editingTicket ? 'Đã cập nhật phiếu điều chuyển.' : 'Đã tạo phiếu điều chuyển. Hãy xuất kho khi hàng sẵn sàng vận chuyển.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tạo được phiếu điều chuyển.')
    } finally {
      setIsSaving(false)
    }
  }

  const editTicket = async (ticketId: number) => {
    setIsSaving(true)
    setError('')
    try {
      const detail = await transferApi.getTicket(ticketId)
      setTicketDetails(previous => ({ ...previous, [ticketId]: detail }))
      setEditingTicket(detail)
      setSourceBranchId(String(detail.fromBranchId))
      setDestinationBranchId(String(detail.toBranchId))
      setNote(detail.note ?? '')
      setShowCreateForm(true)
      setQuantities({})
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được phiếu để chỉnh sửa.')
    } finally {
      setIsSaving(false)
    }
  }

  const cancelTicket = async (ticket: InventoryTransferTicket) => {
    const message = ticket.transferStatus === 'inTransit'
      ? `Hủy phiếu ${ticket.transferCode}? Tồn lô tại kho xuất sẽ được hoàn lại.`
      : `Hủy phiếu ${ticket.transferCode}?`
    if (!window.confirm(message)) return
    setIsSaving(true)
    setError('')
    try {
      await transferApi.cancelTicket(ticket.transferId)
      await Promise.all([reloadTickets(), reloadBatches()])
      setTicketDetails(previous => {
        const next = { ...previous }
        delete next[ticket.transferId]
        return next
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không hủy được phiếu điều chuyển.')
    } finally {
      setIsSaving(false)
    }
  }

  const dispatchTicket = async (ticket: InventoryTransferTicket) => {
    if (!window.confirm(`Xác nhận xuất kho cho phiếu ${ticket.transferCode}? Tồn lô sẽ được trừ ngay.`)) return
    setIsSaving(true)
    setError('')
    try {
      await transferApi.dispatchTicket(ticket.transferId)
      await Promise.all([reloadTickets(), reloadBatches()])
      setTicketDetails(previous => {
        const next = { ...previous }
        delete next[ticket.transferId]
        return next
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không xuất được phiếu điều chuyển.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div style={{ padding: '24px 28px', color: '#1f2937', fontFamily: 'system-ui, -apple-system, sans-serif', maxWidth: 1400, margin: '0 auto', width: '100%', boxSizing: 'border-box', overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a' }}>Điều chuyển kho</h1>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>Lập phiếu từ kho trung tâm đến chi nhánh, theo dõi xuất kho và tình trạng nhận hàng.</p>
        </div>
        <button
          onClick={() => {
            setError('')
            setEditingTicket(null)
            setShowCreateForm(value => !value)
          }}
          disabled={isLoading || sourceBranches.length === 0 || destinationBranches.length === 0}
          style={{ padding: '9px 14px', border: 0, borderRadius: 7, background: '#00a884', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}
        >
          {showCreateForm ? 'Đóng biểu mẫu' : '+ Tạo phiếu điều chuyển'}
        </button>
      </div>

      {error && (
        <div role="alert" style={{ marginBottom: 16, padding: '11px 14px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>
          {error}
          <button onClick={() => setError('')} style={{ float: 'right', border: 0, background: 'transparent', color: '#991b1b', cursor: 'pointer' }}>Đóng</button>
        </div>
      )}

      {showCreateForm && (
        <section style={{ marginBottom: 20, background: '#fff', border: '1px solid #dbe3e8', borderRadius: 9, padding: 18 }}>
          <h2 style={{ margin: '0 0 14px', fontSize: 16, color: '#0f172a' }}>{editingTicket ? `Chỉnh sửa ${editingTicket.transferCode}` : 'Lập phiếu mới'}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 14 }}>
            <label style={{ display: 'grid', gap: 5, fontSize: 12, fontWeight: 700, color: '#475569' }}>
              Kho xuất
              <select value={sourceBranchId} onChange={event => setSourceBranchId(event.target.value)} style={{ padding: '9px 10px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', fontWeight: 400 }}>
                {sourceBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 5, fontSize: 12, fontWeight: 700, color: '#475569' }}>
              Chi nhánh nhận
              <select value={destinationBranchId} onChange={event => setDestinationBranchId(event.target.value)} style={{ padding: '9px 10px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', fontWeight: 400 }}>
                {destinationBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>)}
              </select>
            </label>
            <label style={{ display: 'grid', gap: 5, fontSize: 12, fontWeight: 700, color: '#475569' }}>
              Ghi chú
              <input value={note} onChange={event => setNote(event.target.value)} maxLength={2000} placeholder="Lý do hoặc hướng dẫn giao nhận" style={{ padding: '9px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontWeight: 400 }} />
            </label>
          </div>

          <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 7 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720, fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'left' }}>
                  <th style={{ padding: '10px 12px' }}>Lô hàng / Mặt hàng</th>
                  <th style={{ padding: '10px 12px' }}>Hạn dùng</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Tồn khả dụng</th>
                  <th style={{ padding: '10px 12px', width: 140 }}>SL điều chuyển</th>
                </tr>
              </thead>
              <tbody>
                {isLoadingBatches ? (
                  <tr><td colSpan={4} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>Đang tải lô hàng...</td></tr>
                ) : availableBatches.length === 0 ? (
                  <tr><td colSpan={4} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>Kho xuất không có lô còn tồn, đang hoạt động và chưa hết hạn.</td></tr>
                ) : availableBatches.map(batch => (
                  <tr key={batch.batchId} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '9px 12px' }}>
                      <strong>{batch.itemName}</strong>
                      <div style={{ color: '#94a3b8', fontSize: 11 }}>{batch.batchCode} · {batch.itemType === 'INGREDIENT' ? 'Nguyên liệu' : 'Sản phẩm'} · {batch.unit}</div>
                    </td>
                    <td style={{ padding: '9px 12px', color: '#475569' }}>{batch.expiryDate.slice(0, 10)}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: '#0f172a' }}>{toNumber(batch.remainingQuantity)} {batch.unit}</td>
                    <td style={{ padding: '9px 12px' }}>
                      <input
                        type="number"
                        min="0"
                        max={toNumber(batch.remainingQuantity)}
                        step="0.01"
                        value={quantities[batch.batchId] ?? ''}
                        onChange={event => setQuantities(previous => ({ ...previous, [batch.batchId]: event.target.value }))}
                        aria-label={`Số lượng điều chuyển lô ${batch.batchCode}`}
                        style={{ width: '100%', padding: '7px 8px', border: '1px solid #cbd5e1', borderRadius: 5, boxSizing: 'border-box' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
            <button onClick={() => { setShowCreateForm(false); setEditingTicket(null); setQuantities({}) }} style={{ padding: '8px 13px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#475569', cursor: 'pointer' }}>Hủy</button>
            <button onClick={() => void createTicket()} disabled={isSaving || isLoadingBatches || selectedDetails.length === 0} style={{ padding: '8px 14px', border: 0, borderRadius: 6, background: '#00a884', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              {isSaving ? 'Đang lưu...' : `${editingTicket ? 'Lưu thay đổi' : 'Tạo phiếu'} (${selectedDetails.length} lô)`}
            </button>
          </div>
        </section>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          {([
            ['all', 'Tất cả'],
            ['pending', 'Chờ xuất kho'],
            ['inTransit', 'Đang vận chuyển'],
            ['completed', 'Đã nhận'],
            ['cancelled', 'Đã hủy'],
          ] as const).map(([status, label]) => (
            <button key={status} onClick={() => setStatusFilter(status)} style={{ padding: '7px 11px', border: statusFilter === status ? '1px solid #00a884' : '1px solid #e2e8f0', borderRadius: 999, background: statusFilter === status ? '#ecfdf5' : '#fff', color: statusFilter === status ? '#047857' : '#64748b', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              {label}
            </button>
          ))}
        </div>
        <input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm mã phiếu, kho, chi nhánh..." style={{ padding: '8px 10px', minWidth: 240, border: '1px solid #cbd5e1', borderRadius: 6 }} />
      </div>

      {isLoading ? (
        <div role="status" style={{ padding: 36, textAlign: 'center', color: '#64748b', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9 }}>Đang tải phiếu điều chuyển...</div>
      ) : filteredTickets.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748b', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9 }}>Không có phiếu điều chuyển phù hợp.</div>
      ) : (
        <div style={{ display: 'grid', gap: 10 }}>
          {filteredTickets.map(ticket => {
            const status = transferStatus[ticket.transferStatus]
            const detail = ticketDetails[ticket.transferId]
            const isExpanded = expandedTicketId === ticket.transferId
            return (
              <article key={ticket.transferId} style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', flexWrap: 'wrap', padding: '14px 16px' }}>
                  <button onClick={() => void toggleTicket(ticket.transferId)} style={{ flex: 1, minWidth: 230, border: 0, padding: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ color: '#0f172a' }}>{ticket.transferCode}</strong>
                      <span style={{ padding: '3px 8px', borderRadius: 999, background: status.background, color: status.color, fontSize: 11, fontWeight: 700 }}>{status.label}</span>
                    </div>
                    <div style={{ marginTop: 5, color: '#64748b', fontSize: 12 }}>{ticket.fromBranchName} → {ticket.toBranchName} · {formatDateTime(ticket.createdAt)}</div>
                    {ticket.note && <div style={{ marginTop: 3, color: '#94a3b8', fontSize: 11 }}>{ticket.note}</div>}
                  </button>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ color: '#64748b', fontSize: 12 }}>{ticket.detailCount ?? '—'} lô</span>
                    {ticket.transferStatus === 'pending' && (
                      <button onClick={() => void editTicket(ticket.transferId)} disabled={isSaving} style={{ padding: '8px 11px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#334155', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                        Chỉnh sửa
                      </button>
                    )}
                    {ticket.transferStatus === 'pending' && (
                      <button onClick={() => void dispatchTicket(ticket)} disabled={isSaving} style={{ padding: '8px 11px', border: 0, borderRadius: 6, background: '#0284c7', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                        Xuất kho
                      </button>
                    )}
                    {(ticket.transferStatus === 'pending' || ticket.transferStatus === 'inTransit') && (
                      <button onClick={() => void cancelTicket(ticket)} disabled={isSaving} style={{ padding: '8px 11px', border: 0, borderRadius: 6, background: '#dc2626', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                        Hủy phiếu
                      </button>
                    )}
                  </div>
                </div>
                {isExpanded && (
                  <div style={{ borderTop: '1px solid #f1f5f9', padding: '12px 16px', background: '#fbfdfe' }}>
                    {loadingTicketId === ticket.transferId ? (
                      <div style={{ color: '#64748b', fontSize: 12 }}>Đang tải chi tiết phiếu...</div>
                    ) : detail ? (
                      <>
                        <div style={{ marginBottom: 9, color: '#64748b', fontSize: 11 }}>
                          Xuất kho: {formatDateTime(detail.dispatchedAt)} · Nhận hàng: {formatDateTime(detail.receivedAt)}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                          {detail.details.map(item => (
                            <div key={item.detailId} style={{ padding: '9px 11px', border: '1px solid #e2e8f0', borderRadius: 7, background: '#fff' }}>
                              <strong style={{ fontSize: 12, color: '#334155' }}>{item.itemName}</strong>
                              <div style={{ marginTop: 3, color: '#64748b', fontSize: 11 }}>{item.batchCode} · HSD {item.expiryDate.slice(0, 10)}</div>
                              {item.receivedBatchCode && <div style={{ marginTop: 3, color: '#0f766e', fontSize: 11 }}>Lô mới tại cửa hàng: {item.receivedBatchCode}</div>}
                              <div style={{ marginTop: 4, color: '#047857', fontSize: 12, fontWeight: 700 }}>{toNumber(item.quantity)} {item.unit}</div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div style={{ color: '#64748b', fontSize: 12 }}>Không có chi tiết phiếu.</div>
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
