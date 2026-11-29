import { useEffect, useMemo, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { employee, inventory } from '../lib/api'
import type {
  CounterDisposalTicketRecord,
  CounterInventoryBatchRecord,
} from '../lib/api/inventory'
import { useToast } from '../components/ToastProvider'

interface Props { onBack: () => void }

type DisposalDetail = { counterId: number; quantity: number }

const reasons = ['Đổ vỡ', 'Hư hỏng', 'Hết hạn', 'Sai lệch kiểm kê', 'Khác']

function quantity(value: number | string) {
  return Number(value).toLocaleString('vi-VN')
}

function dateLabel(value: string) {
  return new Date(value).toLocaleString('vi-VN')
}

function activeBatches(batches: CounterInventoryBatchRecord[]) {
  return batches.filter(batch => batch.status === 'ACTIVE' && Number(batch.remainingQuantity) > 0)
}

export default function CancellationView({ onBack }: Props) {
  const showToast = useToast()
  const [batches, setBatches] = useState<CounterInventoryBatchRecord[]>([])
  const [tickets, setTickets] = useState<CounterDisposalTicketRecord[]>([])
  const [details, setDetails] = useState<DisposalDetail[]>([])
  const [selectedCounterId, setSelectedCounterId] = useState('')
  const [quantityInput, setQuantityInput] = useState('1')
  const [reason, setReason] = useState(reasons[0])
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const availableBatches = useMemo(() => activeBatches(batches), [batches])
  const selectedBatch = availableBatches.find(batch => batch.counterId === Number(selectedCounterId))
  const branchName = employee.getSession()?.employee.branchName ?? 'Chi nhánh'

  const loadData = async () => {
    setLoading(true)
    try {
      const [batchRecords, ticketRecords] = await Promise.all([
        inventory.findBatches(),
        inventory.findDisposalTickets(),
      ])
      setBatches(batchRecords)
      setTickets(ticketRecords.filter(ticket => ticket.inventoryScope === 'COUNTER'))
      setError('')
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không tải được dữ liệu hao hụt kho quầy.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const addDetail = () => {
    const batch = selectedBatch
    const parsedQuantity = Number(quantityInput)
    if (!batch) {
      setError('Chọn lô hàng tại quầy cần hủy.')
      return
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(quantityInput) || !Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setError('Số lượng phải lớn hơn 0 và tối đa 2 chữ số thập phân.')
      return
    }

    const alreadyAdded = details.find(detail => detail.counterId === batch.counterId)
    const totalRequested = parsedQuantity + (alreadyAdded?.quantity ?? 0)
    if (totalRequested > Number(batch.remainingQuantity)) {
      setError(`Số lượng hủy vượt tồn quầy của lô này (${quantity(batch.remainingQuantity)} ${batch.unit}).`)
      return
    }

    setDetails(current => alreadyAdded
      ? current.map(detail => detail.counterId === batch.counterId
        ? { ...detail, quantity: totalRequested }
        : detail)
      : [...current, { counterId: batch.counterId, quantity: parsedQuantity }])
    setSelectedCounterId('')
    setQuantityInput('1')
    setError('')
  }

  const updateDetailQuantity = (counterId: number, value: string) => {
    if (value !== '' && !/^\d*(?:\.\d{0,2})?$/.test(value)) return
    const batch = availableBatches.find(item => item.counterId === counterId)
    const parsedQuantity = Number(value)
    if (batch && value !== '' && parsedQuantity > Number(batch.remainingQuantity)) {
      setError(`Số lượng hủy vượt tồn quầy của lô này (${quantity(batch.remainingQuantity)} ${batch.unit}).`)
      return
    }
    setDetails(current => current.map(detail => detail.counterId === counterId
      ? { ...detail, quantity: value === '' || !Number.isFinite(parsedQuantity) ? 0 : parsedQuantity }
      : detail))
    setError('')
  }

  const createTicket = async () => {
    const validDetails = details.filter(detail => detail.quantity > 0)
    if (validDetails.length === 0) {
      setError('Thêm ít nhất một lô và số lượng cần hủy.')
      return
    }
    if (validDetails.length !== details.length) {
      setError('Nhập số lượng hợp lệ cho tất cả các lô đã chọn.')
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const result = await inventory.createDisposalTicket({
        reason: reason === 'Khác' && note.trim() ? note.trim() : reason,
        note: reason === 'Khác' ? undefined : note.trim() || undefined,
        shiftId: employee.getSession()?.shift?.shiftId,
        details: validDetails,
      })
      setTickets(current => [result, ...current.filter(ticket => ticket.ticketId !== result.ticketId)])
      setDetails([])
      setNote('')
      showToast(`Đã tạo phiếu ${result.ticketCode}; tồn kho quầy sẽ được trừ sau khi Quản lý/Admin duyệt.`)

      try {
        setBatches(await inventory.findBatches())
      } catch (cause) {
        const message = cause instanceof Error
          ? `Phiếu đã được tạo nhưng không tải lại được tồn kho: ${cause.message}`
          : 'Phiếu đã được tạo nhưng không tải lại được tồn kho.'
        setError(message)
        showToast(message, 'error')
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Không thể tạo phiếu hao hụt kho quầy.'
      setError(message)
      showToast(message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const ticketBatchNames = (ticket: CounterDisposalTicketRecord) => {
    const count = ticket.detailCount ?? ticket.details?.length ?? 0
    return count === 1 ? '1 mặt hàng' : `${count} mặt hàng`
  }

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--background)' }}>
      <header className="flex shrink-0 items-center gap-4 px-6 py-4"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} className="h-9 w-9 rounded-xl"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>←</button>
        <div>
          <h1 className="font-black text-xl">Hao hụt / đổ vỡ kho quầy</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>{branchName} · Ghi nhận hao hụt chờ quản lý duyệt</p>
        </div>
        <button onClick={() => void loadData()} disabled={loading || submitting}
          className="ml-auto rounded-xl px-3 py-2 text-sm font-bold"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#CBD5E1' }}>
          Làm mới
        </button>
      </header>

      <main className="flex-1 overflow-auto p-5 lg:p-6">
        <div className="mx-auto grid max-w-6xl gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(320px,0.7fr)]">
          <section className="rounded-2xl p-5"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <h2 className="text-lg font-black">Tạo phiếu hủy hàng hóa</h2>
            <p className="mt-1 text-sm" style={{ color: '#94A3B8' }}>
              Chọn lô đã cấp ra quầy và nhập số lượng thực tế bị hao hụt.
            </p>
            <p className="mt-3 rounded-xl px-3 py-2 text-xs font-semibold"
              style={{ background: 'rgba(248,113,113,0.1)', color: '#FCA5A5', border: '1px solid rgba(248,113,113,0.2)' }}>
              Phiếu sẽ chờ Quản lý/Admin duyệt; tồn kho chỉ bị trừ sau khi được duyệt. Cần có ca làm việc đang mở.
            </p>

            {error && <p role="alert" className="mt-4 text-sm font-semibold" style={{ color: '#F87171' }}>{error}</p>}

            <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px_auto]">
              <label className="text-xs font-bold" style={{ color: '#94A3B8' }}>
                Lô hàng tại quầy
                <select value={selectedCounterId} onChange={event => setSelectedCounterId(event.target.value)}
                  disabled={loading || submitting}
                  className="mt-2 w-full rounded-xl px-3 py-3 text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                  <option value="">Chọn mặt hàng / lô</option>
                  {availableBatches.map(batch => (
                    <option key={batch.counterId} value={batch.counterId}>
                      {batch.itemName} · {batch.batchCode} · còn {quantity(batch.remainingQuantity)} {batch.unit}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-bold" style={{ color: '#94A3B8' }}>
                Số lượng hủy
                <NumericInput min="0.01" value={quantityInput}
                  onChange={event => setQuantityInput(event.target.value)} disabled={submitting}
                  className="mt-2 w-full rounded-xl px-3 py-3 text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </label>
              <button onClick={addDetail} disabled={loading || submitting || !selectedBatch}
                className="self-end rounded-xl px-4 py-3 text-sm font-black"
                style={{ background: '#334155', color: '#F8FAFC', border: 'none', opacity: loading || submitting || !selectedBatch ? 0.55 : 1 }}>
                Thêm lô
              </button>
            </div>
            {selectedBatch && (
              <p className="mt-2 text-xs" style={{ color: '#64748B' }}>
                Hạn sử dụng: {new Date(selectedBatch.expiryDate).toLocaleDateString('vi-VN')} · Tồn: {quantity(selectedBatch.remainingQuantity)} {selectedBatch.unit}
              </p>
            )}
            {!loading && availableBatches.length === 0 && (
              <p className="mt-3 text-sm" style={{ color: '#94A3B8' }}>
                Không có lô hàng còn tồn tại quầy để lập phiếu hủy.
              </p>
            )}

            <div className="mt-5 overflow-x-auto rounded-xl" style={{ border: '1px solid var(--border)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: 'var(--muted)', color: '#94A3B8' }}>
                    {['Mặt hàng / lô', 'Tồn hiện tại', 'Số lượng hủy', ''].map((label, index) => (
                      <th key={`${label}-${index}`} className="px-3 py-3 text-left text-xs">{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {details.map(detail => {
                    const batch = availableBatches.find(item => item.counterId === detail.counterId)
                    if (!batch) return null
                    return (
                      <tr key={detail.counterId} style={{ borderTop: '1px solid var(--border)' }}>
                        <td className="px-3 py-3 font-semibold">{batch.itemName}<span className="block text-xs font-normal" style={{ color: '#64748B' }}>{batch.batchCode}</span></td>
                        <td className="px-3 py-3">{quantity(batch.remainingQuantity)} {batch.unit}</td>
                        <td className="px-3 py-3">
                          <NumericInput min="0.01" max={batch.remainingQuantity}
                            value={detail.quantity || ''} onChange={event => updateDetailQuantity(detail.counterId, event.target.value)}
                            className="w-24 rounded-lg px-2 py-2 outline-none"
                            style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                          <span className="ml-2 text-xs" style={{ color: '#94A3B8' }}>{batch.unit}</span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button onClick={() => setDetails(current => current.filter(item => item.counterId !== detail.counterId))}
                            disabled={submitting} aria-label={`Xóa ${batch.itemName} khỏi phiếu`}
                            style={{ color: '#F87171' }}>Xóa</button>
                        </td>
                      </tr>
                    )
                  })}
                  {details.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-3 py-8 text-center text-sm" style={{ color: '#64748B' }}>
                        Chưa thêm mặt hàng nào vào phiếu.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-bold" style={{ color: '#94A3B8' }}>
                Lý do
                <select value={reason} onChange={event => setReason(event.target.value)}
                  disabled={submitting}
                  className="mt-2 w-full rounded-xl px-3 py-3 text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                  {reasons.map(option => <option key={option} value={option}>{option}</option>)}
                </select>
              </label>
              <label className="text-xs font-bold" style={{ color: '#94A3B8' }}>
                {reason === 'Khác' ? 'Mô tả lý do' : 'Ghi chú (không bắt buộc)'}
                <input value={note} onChange={event => setNote(event.target.value)} disabled={submitting}
                  maxLength={500}
                  className="mt-2 w-full rounded-xl px-3 py-3 text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                  placeholder={reason === 'Khác' ? 'Nhập lý do hủy' : 'Thông tin bổ sung'} />
              </label>
            </div>
            <button onClick={() => void createTicket()}
              disabled={submitting || loading || details.length === 0 || (reason === 'Khác' && !note.trim())}
              className="mt-5 w-full rounded-xl py-3 text-sm font-black"
              style={{ background: '#EF4444', color: '#fff', border: 'none', opacity: submitting || loading || details.length === 0 ? 0.55 : 1 }}>
              {submitting ? 'Đang tạo phiếu...' : 'Gửi phiếu chờ duyệt'}
            </button>
          </section>

          <section className="rounded-2xl p-5"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black">Phiếu hao hụt gần đây</h2>
                <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>Chỉ hiển thị phiếu của {branchName}</p>
              </div>
              <span className="rounded-lg px-2 py-1 text-xs font-bold"
                style={{ background: 'var(--muted)', color: '#CBD5E1' }}>{tickets.length}</span>
            </div>
            {loading ? (
              <p className="py-8 text-center text-sm" style={{ color: '#64748B' }}>Đang tải phiếu...</p>
            ) : tickets.length === 0 ? (
              <p className="py-8 text-center text-sm" style={{ color: '#64748B' }}>Chưa có phiếu hao hụt.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {tickets.slice(0, 8).map(ticket => (
                  <article key={ticket.ticketId} className="rounded-xl p-3"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                    <div className="flex items-start justify-between gap-2">
                      <strong className="text-sm">{ticket.ticketCode}</strong>
                      <span className="text-xs font-bold" style={{ color: '#FCA5A5' }}>
                        {Number(ticket.totalAmount).toLocaleString('vi-VN')}đ
                      </span>
                    </div>
                    <p className="mt-1 text-xs" style={{ color: '#CBD5E1' }}>{ticket.reason} · {ticketBatchNames(ticket)}</p>
                    <p className="mt-1 text-[11px] font-bold" style={{ color: ticket.processingStatus === 'pending' ? '#FBBF24' : '#34D399' }}>
                      {ticket.processingStatus === 'pending' ? 'Chờ duyệt' : ticket.processingStatus === 'completed' ? 'Đã duyệt' : ticket.processingStatus}
                    </p>
                    <p className="mt-1 text-[11px]" style={{ color: '#64748B' }}>{dateLabel(ticket.disposalTime)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
