import { useEffect, useState } from 'react'
import { inventoryTransfer as transferApi } from '../lib/api'
import type { InventoryTransferStatus, InventoryTransferTicket, InventoryTransferTicketDetail } from '../lib/api'

const transferStatus: Record<InventoryTransferStatus, { label: string; color: string; background: string }> = {
  pending: { label: 'Chờ kho xuất', color: '#92400e', background: '#fef3c7' },
  inTransit: { label: 'Đang vận chuyển', color: '#1d4ed8', background: '#dbeafe' },
  completed: { label: 'Đã nhận hàng', color: '#15803d', background: '#dcfce7' },
  cancelled: { label: 'Đã hủy', color: '#b91c1c', background: '#fee2e2' },
}

function formatDateTime(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

export default function TransferConfirm({ storeId, storeName }: { storeId: number; storeName: string }) {
  const [tickets, setTickets] = useState<InventoryTransferTicket[]>([])
  const [details, setDetails] = useState<Record<number, InventoryTransferTicketDetail>>({})
  const [filter, setFilter] = useState<'all' | 'pending' | 'inTransit' | 'completed'>('inTransit')
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null)
  const [loadingTicketId, setLoadingTicketId] = useState<number | null>(null)
  const [savingTicketId, setSavingTicketId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  const loadTickets = async () => {
    setError('')
    try {
      const records = await transferApi.findTickets(storeId)
      setTickets(records.filter(ticket => ticket.toBranchId === storeId))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được phiếu điều chuyển.')
    }
  }

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      try {
        const records = await transferApi.findTickets(storeId)
        if (active) setTickets(records.filter(ticket => ticket.toBranchId === storeId))
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được phiếu điều chuyển.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [storeId])

  const visibleTickets = tickets.filter(ticket => filter === 'all' || ticket.transferStatus === filter)

  const toggleTicket = async (ticket: InventoryTransferTicket) => {
    if (expandedTicketId === ticket.transferId) {
      setExpandedTicketId(null)
      return
    }
    setExpandedTicketId(ticket.transferId)
    if (details[ticket.transferId]) return

    setLoadingTicketId(ticket.transferId)
    setError('')
    try {
      const detail = await transferApi.getTicket(ticket.transferId)
      setDetails(previous => ({ ...previous, [ticket.transferId]: detail }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết phiếu.')
    } finally {
      setLoadingTicketId(null)
    }
  }

  const receiveTicket = async (ticket: InventoryTransferTicket) => {
    if (!window.confirm(`Xác nhận đã nhận đủ hàng cho phiếu ${ticket.transferCode}?`)) return
    setSavingTicketId(ticket.transferId)
    setError('')
    try {
      await transferApi.receiveTicket(ticket.transferId)
      await loadTickets()
      setDetails(previous => {
        const next = { ...previous }
        delete next[ticket.transferId]
        return next
      })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không xác nhận nhận hàng được.')
    } finally {
      setSavingTicketId(null)
    }
  }

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937', maxWidth: 1200, width: '100%', boxSizing: 'border-box', overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: 0 }}>Xác nhận điều chuyển kho</h1>
          <p style={{ fontSize: 13, color: '#64748b', margin: '5px 0 0' }}>Xác nhận nhận lô vào kho cửa hàng; sau đó có thể cấp tiếp từ kho cửa hàng sang kho quầy.</p>
        </div>
        <span style={{ padding: '6px 11px', borderRadius: 999, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: 12, fontWeight: 700 }}>
          🏪 {storeName}
        </span>
      </div>

      {error && (
        <div role="alert" style={{ marginBottom: 14, padding: '10px 13px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>
          {error}
          <button onClick={() => setError('')} style={{ float: 'right', border: 0, background: 'transparent', color: '#991b1b', cursor: 'pointer' }}>Đóng</button>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        {([
          ['inTransit', 'Đang vận chuyển'],
          ['pending', 'Chờ kho xuất'],
          ['completed', 'Đã nhận'],
          ['all', 'Tất cả'],
        ] as const).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            style={{
              height: 36,
              borderRadius: 999,
              border: filter === value ? '1px solid #0ea5a0' : '1px solid #e5e7eb',
              background: filter === value ? '#ecfdf5' : '#fff',
              color: filter === value ? '#047857' : '#64748b',
              padding: '0 13px',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div role="status" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 40, textAlign: 'center', color: '#64748b' }}>Đang tải phiếu điều chuyển...</div>
      ) : visibleTickets.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: 48, textAlign: 'center', color: '#94a3b8' }}>
          <div style={{ fontSize: 34, marginBottom: 8 }}>📦</div>
          <strong style={{ fontSize: 14 }}>Không có phiếu điều chuyển</strong>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {visibleTickets.map(ticket => {
            const status = transferStatus[ticket.transferStatus]
            const detail = details[ticket.transferId]
            const expanded = expandedTicketId === ticket.transferId
            return (
              <article key={ticket.transferId} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: 16, flexWrap: 'wrap' }}>
                  <button onClick={() => void toggleTicket(ticket)} style={{ flex: 1, minWidth: 230, border: 0, padding: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: 'inherit' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 14 }}>{ticket.transferCode}</strong>
                      <span style={{ fontSize: 11, fontWeight: 700, borderRadius: 999, padding: '3px 8px', background: status.background, color: status.color }}>{status.label}</span>
                    </div>
                    <div style={{ color: '#64748b', fontSize: 12, marginTop: 5 }}>{ticket.fromBranchName} → {ticket.toBranchName} · {formatDateTime(ticket.createdAt)}</div>
                    {ticket.note && <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 3 }}>{ticket.note}</div>}
                  </button>
                  {ticket.transferStatus === 'inTransit' && (
                    <button
                      onClick={() => void receiveTicket(ticket)}
                      disabled={savingTicketId !== null}
                      style={{ height: 36, borderRadius: 7, border: 'none', background: '#0ea5a0', color: '#fff', padding: '0 14px', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
                    >
                      {savingTicketId === ticket.transferId ? 'Đang xác nhận...' : 'Xác nhận nhận hàng'}
                    </button>
                  )}
                </div>
                {expanded && (
                  <div style={{ borderTop: '1px solid #f1f5f9', padding: '12px 16px', background: '#fbfdfe' }}>
                    {loadingTicketId === ticket.transferId ? (
                      <div style={{ color: '#64748b', fontSize: 12 }}>Đang tải chi tiết phiếu...</div>
                    ) : detail ? (
                      <>
                        <div style={{ marginBottom: 9, color: '#64748b', fontSize: 11 }}>
                          Xuất kho: {formatDateTime(detail.dispatchedAt)} · Nhận hàng: {formatDateTime(detail.receivedAt)}
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8 }}>
                          {detail.details.map(item => (
                            <div key={item.detailId} style={{ border: '1px solid #edf0f2', borderRadius: 8, background: '#fff', padding: '10px 12px' }}>
                              <div style={{ fontSize: 12, fontWeight: 700, color: '#334155' }}>{item.itemName}</div>
                              <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>{item.batchCode} · HSD {item.expiryDate.slice(0, 10)}</div>
                              {item.receivedBatchCode && <div style={{ fontSize: 11, color: '#0f766e', marginTop: 3 }}>Lô mới tại cửa hàng: {item.receivedBatchCode}</div>}
                              <div style={{ fontSize: 13, color: '#0ea5a0', fontWeight: 800, marginTop: 4 }}>{Number(item.quantity).toLocaleString('vi-VN')} {item.unit}</div>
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
