import { useEffect, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  authStore,
  invoice,
  type AdminInvoiceDetail,
  type AdminInvoiceRecord,
} from '../lib/api'

function fmt(value: number | string) {
  return Number(value).toLocaleString('vi-VN') + 'đ'
}

const paymentLabels: Record<string, { label: string; color: string }> = {
  CASH: { label: 'Tiền mặt', color: '#10b981' },
  bankTransfer: { label: 'Chuyển khoản', color: '#6366f1' },
}

export default function Invoices({
  storeName = 'Cơ sở',
  branchId,
}: {
  storeName?: string
  branchId?: number
}) {
  const [records, setRecords] = useState<AdminInvoiceRecord[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'cancelled'>('all')
  const [dateFilter, setDateFilter] = useState('')
  const [detail, setDetail] = useState<AdminInvoiceDetail | null>(null)
  const [cancelInvoice, setCancelInvoice] = useState<AdminInvoiceRecord | null>(null)
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      setRecords(await invoice.findAll(branchId))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được danh sách hóa đơn.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [branchId])

  const isPaid = (record: AdminInvoiceRecord) =>
    record.processingStatus.toLowerCase() === 'paid'
  const filtered = records.filter(record => {
    const status = record.processingStatus.toLowerCase()
    const matchesStatus =
      statusFilter === 'all'
      || (statusFilter === 'paid' && isPaid(record))
      || (statusFilter === 'cancelled' && status === 'cancelled')
    const haystack = `${record.invoiceCode} ${record.employeeNameSnapshot ?? ''}`.toLowerCase()
    const matchesSearch = !search || haystack.includes(search.toLowerCase())
    const matchesDate = !dateFilter
      || new Date(record.createdAt).toISOString().slice(0, 10) === dateFilter
    return matchesStatus && matchesSearch && matchesDate
  })
  const paidRecords = records.filter(isPaid)
  const cancelledCount = records.filter(record => record.processingStatus.toLowerCase() === 'cancelled').length
  const paidRevenue = paidRecords.reduce((sum, record) => sum + Number(record.finalAmount), 0)

  const exportInvoices = () => {
    const rows = filtered.map(record => ({
      'Mã hóa đơn': record.invoiceCode,
      'Thời gian': new Date(record.createdAt).toLocaleString('vi-VN'),
      'Thu ngân': record.employeeNameSnapshot ?? '',
      'Tổng tiền': Number(record.totalAmount),
      'Giảm giá': Number(record.discountAmount),
      'Thành tiền': Number(record.finalAmount),
      'Phương thức thanh toán': paymentLabels[record.paymentMethod]?.label ?? record.paymentMethod,
      'Trạng thái': record.processingStatus,
    }))
    const worksheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Danh mục hóa đơn')
    XLSX.writeFile(workbook, `danh-muc-hoa-don-${new Date().toISOString().slice(0, 10)}.xlsx`)
  }

  const openDetail = async (record: AdminInvoiceRecord) => {
    setError('')
    try {
      setDetail(await invoice.findByCode(record.invoiceCode))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được chi tiết hóa đơn.')
    }
  }

  const confirmCancel = async () => {
    if (!cancelInvoice || !reason.trim()) return
    setSubmitting(true)
    setError('')
    try {
      const identity = authStore.getIdentity()
      await invoice.cancel(cancelInvoice.invoiceCode, reason.trim(), identity?.employeeId)
      setCancelInvoice(null)
      setReason('')
      await load()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không thể hủy hóa đơn.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1200, width: '100%', boxSizing: 'border-box' }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Lịch sử hóa đơn & Hủy đơn</h1>
          <div style={{ display: 'flex', gap: 8, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13, color: '#9ca3af' }}>Dữ liệu hóa đơn từ hệ thống POS</span>
            <span style={{ background: '#ecfdf5', color: '#0ea5a0', fontSize: 11.5, fontWeight: 600, padding: '2px 10px', borderRadius: 9999 }}>
              🏬 {storeName}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <input type="date" value={dateFilter} onChange={event => setDateFilter(event.target.value)} style={{ fontSize: 12.5 }} />
          <button type="button" className="btn btn-secondary" onClick={exportInvoices} disabled={filtered.length === 0}>
            ↓ Xuất Excel
          </button>
        </div>
      </div>

      {error && <div role="alert" style={{ marginBottom: 12, color: '#b91c1c', background: '#fef2f2', borderRadius: 8, padding: '10px 12px' }}>{error}</div>}

      <div className="kpi-4" style={{ marginBottom: 20 }}>
        {[
          ['Tổng doanh thu hóa đơn', fmt(paidRevenue), '#0ea5a0'],
          ['Hóa đơn thành công', `${paidRecords.length} đơn`, '#10b981'],
          ['Hóa đơn bị hủy', `${cancelledCount} đơn`, '#ef4444'],
          ['Giá trị trung bình / đơn', fmt(paidRecords.length ? paidRevenue / paidRecords.length : 0), '#6366f1'],
        ].map(([label, value, color]) => (
          <div key={label} className="stat-card">
            <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', marginBottom: 6 }}>{label}</div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 700, color }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <input type="search" placeholder="Tìm mã đơn, thu ngân..." value={search} onChange={event => setSearch(event.target.value)} style={{ width: 220, fontSize: 13 }} />
        <div style={{ display: 'flex', border: '1px solid #e5e7eb', borderRadius: 6, overflow: 'hidden' }}>
          {([['all', 'Tất cả'], ['paid', 'Thành công'], ['cancelled', 'Đã hủy']] as const).map(([value, label]) => (
            <button key={value} onClick={() => setStatusFilter(value)} style={{ padding: '6px 14px', fontSize: 12.5, background: statusFilter === value ? '#0ea5a0' : '#fff', color: statusFilter === value ? '#fff' : '#6b7280', border: 'none', cursor: 'pointer' }}>{label}</button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ padding: 24, color: '#64748b' }}>Đang tải hóa đơn...</div>
      ) : (
        <div className="card-scroll">
          <table style={{ minWidth: 700 }}>
            <thead><tr><th>Mã đơn</th><th>Thời gian</th><th>Thu ngân</th><th>Tổng tiền</th><th>Phương thức TT</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {filtered.map(record => {
                const paid = isPaid(record)
                const payment = paymentLabels[record.paymentMethod] ?? { label: record.paymentMethod, color: '#64748b' }
                return (
                  <tr key={record.invoiceId}>
                    <td className="mono" style={{ fontWeight: 700, fontSize: 12.5 }}>{record.invoiceCode}</td>
                    <td style={{ fontSize: 13 }}>{new Date(record.createdAt).toLocaleString('vi-VN')}</td>
                    <td style={{ fontSize: 13, fontWeight: 500 }}>{record.employeeNameSnapshot ?? '—'}</td>
                    <td className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: paid ? '#0ea5a0' : '#9ca3af', textDecoration: paid ? 'none' : 'line-through' }}>{fmt(record.finalAmount)}</td>
                    <td><span style={{ background: `${payment.color}20`, color: payment.color, padding: '2px 8px', borderRadius: 9999, fontSize: 11.5, fontWeight: 600 }}>{payment.label}</span></td>
                    <td>{paid ? <span className="badge badge-green">✓ Thành công</span> : <span className="badge badge-red">✕ Đã hủy</span>}</td>
                    <td><div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-secondary" style={{ fontSize: 11, padding: '3px 10px' }} onClick={() => void openDetail(record)}>Chi tiết</button>
                      {paid && <button className="btn btn-danger" style={{ fontSize: 11, padding: '3px 10px' }} onClick={() => { setCancelInvoice(record); setReason('') }}>Hủy đơn</button>}
                    </div></td>
                  </tr>
                )
              })}
              {filtered.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>Không có hóa đơn phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {detail && (
        <div className="modal-backdrop">
          <div className="invoice-print" style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 480, maxHeight: '90vh', overflow: 'auto' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{detail.invoiceCode}</div>
                <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{new Date(detail.createdAt).toLocaleString('vi-VN')}</div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>{detail.branchNameSnapshot ?? storeName} · {detail.employeeNameSnapshot ?? '—'}</div>
                {detail.customerNameSnapshot && <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>Khách hàng: {detail.customerNameSnapshot}</div>}
              </div>
              <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => window.print()}>In hóa đơn</button>
                <button onClick={() => setDetail(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
              </div>
            </div>
            <div style={{ padding: 24 }}>
              {detail.items.map(item => (
                <div key={item.detailId} style={{ padding: '8px 0', borderBottom: '1px dashed #f3f4f6', fontSize: 13.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span>{item.productName}{item.sizeName ? ` · ${item.sizeName}` : ''} × {item.quantity}</span>
                    <strong>{fmt(item.subtotal)}</strong>
                  </div>
                  <div style={{ marginTop: 3, fontSize: 11, color: '#6b7280' }}>Đá {item.icePercentage}% · Đường {item.sugarPercentage}%</div>
                  {item.toppings.map((topping, index) => (
                    <div key={`${item.detailId}-topping-${index}`} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3, paddingLeft: 10, fontSize: 11, color: '#6b7280' }}>
                      <span>+ {topping.toppingName} × {topping.quantity}</span>
                      <span>{fmt(topping.subtotal)}</span>
                    </div>
                  ))}
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 14 }}><span>Tạm tính</span><strong>{fmt(detail.totalAmount)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}><span>Giảm giá</span><strong>-{fmt(detail.discountAmount)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10, borderTop: '1px solid #e5e7eb', paddingTop: 10 }}><strong>Thành tiền</strong><strong style={{ color: '#0ea5a0', fontSize: 18 }}>{fmt(detail.finalAmount)}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: '#6b7280' }}>
                <span>Thanh toán</span>
                <span>{paymentLabels[detail.paymentMethod]?.label ?? detail.paymentMethod}</span>
              </div>
              {detail.paymentMethod === 'CASH' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 12, color: '#6b7280' }}>
                    <span>Khách đưa</span><span>{fmt(detail.cashReceived)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 12, color: '#6b7280' }}>
                    <span>Tiền thối</span><span>{fmt(detail.changeAmount)}</span>
                  </div>
                </>
              )}
              {detail.cancelReason && <div style={{ marginTop: 12, background: '#fef2f2', color: '#991b1b', borderRadius: 8, padding: '10px 14px', fontSize: 13 }}>Lý do hủy: {detail.cancelReason}</div>}
            </div>
          </div>
        </div>
      )}

      {cancelInvoice && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 460 }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6' }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: '#ef4444' }}>Hủy hóa đơn</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 3 }}>{cancelInvoice.invoiceCode} · {fmt(cancelInvoice.finalAmount)}</div>
            </div>
            <div style={{ padding: 24 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 8 }}>* Lý do hủy đơn</label>
              <select value={reason} onChange={event => setReason(event.target.value)} style={{ width: '100%', fontSize: 13 }}>
                <option value="">— Chọn lý do —</option>
                {['Khách đổi ý', 'Nhập nhầm món', 'Lỗi pha chế', 'Khách không đến', 'Lý do khác'].map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCancelInvoice(null)}>Hủy bỏ</button>
              <button className="btn btn-danger" disabled={!reason.trim() || submitting} onClick={() => void confirmCancel()}>{submitting ? 'Đang xử lý...' : 'Xác nhận hủy đơn'}</button>
            </div>
          </div>
        </div>
      )}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          .invoice-print, .invoice-print * { visibility: visible !important; }
          .invoice-print {
            position: fixed !important;
            inset: 0 !important;
            width: 100% !important;
            max-width: none !important;
            max-height: none !important;
            overflow: visible !important;
            border-radius: 0 !important;
            color: #111 !important;
            box-shadow: none !important;
          }
          .invoice-print .no-print { display: none !important; }
        }
      `}</style>
    </div>
  )
}
