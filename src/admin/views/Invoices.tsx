import { useState } from 'react'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

const INVOICES = [
  { id: '#INV-0241', time: '16:47', cashier: 'Trần Văn Minh', total: 85000, payment: 'CASH' as const, status: 'paid' as const, items: [{ name: 'Nước cam tươi', qty: 1, price: 35000 }, { name: 'Sinh tố bơ', qty: 1, price: 45000 }, { name: 'Trân châu đen', qty: 1, price: 5000 }] },
  { id: '#INV-0240', time: '15:32', cashier: 'Trần Văn Minh', total: 120000, payment: 'bankTransfer' as const, status: 'paid' as const, items: [{ name: 'Trà sữa trân châu', qty: 2, price: 40000 }, { name: 'Matcha latte', qty: 1, price: 50000 }, { name: 'Kem cheese', qty: 2, price: 8000 }, { name: 'Thạch nha đam', qty: 1, price: 5000 }] },
  { id: '#INV-0239', time: '14:55', cashier: 'Nguyễn Thị Lan', total: 56000, payment: 'WALLET' as const, status: 'paid' as const, items: [{ name: 'Cà phê sữa đá', qty: 2, price: 28000 }] },
  { id: '#INV-0234', time: '13:47', cashier: 'Trần Văn Minh', total: 85000, payment: 'bankTransfer' as const, status: 'cancelled' as const, cancelReason: 'Lỗi pha chế — khách đổi món', items: [{ name: 'Sinh tố bơ', qty: 1, price: 45000 }, { name: 'Trà đào', qty: 1, price: 30000 }, { name: 'Thạch cà phê', qty: 2, price: 5000 }] },
  { id: '#INV-0228', time: '11:20', cashier: 'Nguyễn Thị Lan', total: 70000, payment: 'CASH' as const, status: 'paid' as const, items: [{ name: 'Nước ép dưa hấu', qty: 2, price: 32000 }, { name: 'Chanh dây', qty: 1, price: 30000 }] },
  { id: '#INV-0215', time: '09:05', cashier: 'Nguyễn Thị Lan', total: 100000, payment: 'SPLIT' as const, status: 'paid' as const, items: [{ name: 'Matcha latte', qty: 2, price: 50000 }] },
]

const paymentLabels: Record<string, { label: string; color: string }> = {
  CASH:          { label: 'Tiền mặt',     color: '#10b981' },
  bankTransfer: { label: 'Chuyển khoản', color: '#6366f1' },
  WALLET:        { label: 'Ví điện tử',   color: '#f59e0b' },
  SPLIT:         { label: 'Kết hợp',      color: '#8b5cf6' },
}

type CancelModal = {
  invoice: typeof INVOICES[0]
  reason: string
  pin: string
  refundStock: boolean
}

export default function Invoices({ storeName = 'Cơ sở 1' }: { storeName?: string }) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'cancelled'>('all')
  const [detailInvoice, setDetailInvoice] = useState<typeof INVOICES[0] | null>(null)
  const [cancelModal, setCancelModal] = useState<CancelModal | null>(null)

  const filtered = INVOICES.filter(inv => {
    const matchSearch = search === '' || inv.id.includes(search) || inv.cashier.toLowerCase().includes(search.toLowerCase())
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter
    return matchSearch && matchStatus
  })

  const totalRevenue = INVOICES.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0)
  const cancelledCount = INVOICES.filter(i => i.status === 'cancelled').length

  const cancelReasons = ['Khách đổi ý', 'Nhập nhầm món', 'Lỗi pha chế', 'Khách không đến', 'Lý do khác']

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1200 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Lịch sử hóa đơn & Hủy đơn</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' as const }}>
            <span style={{ fontSize: 13, color: '#9ca3af' }}>Quản lý đơn hàng và xử lý hoàn tiền</span>
            <span style={{ background: '#ecfdf5', color: '#0ea5a0', fontSize: 11.5, fontWeight: 600, padding: '2px 10px', borderRadius: 9999, border: '1px solid #a7f3d0' }}>
              🏬 {storeName}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="date" defaultValue="2025-08-11" style={{ fontSize: 12.5 }} />
        </div>
      </div>

      {/* KPI strip */}
      <div className="kpi-4" style={{ marginBottom: 20 }}>
        {[
          { label: 'Tổng doanh thu hóa đơn', value: fmt(totalRevenue), color: '#0ea5a0' },
          { label: 'Hóa đơn thành công', value: `${INVOICES.filter(i => i.status === 'paid').length} đơn`, color: '#10b981' },
          { label: 'Hóa đơn bị hủy', value: `${cancelledCount} đơn`, color: cancelledCount > 0 ? '#ef4444' : '#9ca3af' },
          { label: 'Giá trị trung bình / đơn', value: fmt(Math.round(totalRevenue / INVOICES.filter(i => i.status === 'paid').length)), color: '#6366f1' },
        ].map(k => (
          <div key={k.label} className="stat-card">
            <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{k.label}</div>
            <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: k.color }}>{k.value}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' as const, alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Tìm mã đơn, thu ngân..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ width: 220, fontSize: 13 }}
        />
        <div style={{ display: 'flex', gap: 0, border: '1px solid #e5e7eb', borderRadius: 6, overflow: 'hidden' }}>
          {([['all', 'Tất cả'], ['paid', 'Thành công'], ['cancelled', 'Đã hủy']] as const).map(([v, l]) => (
            <button
              key={v}
              onClick={() => setStatusFilter(v)}
              style={{ padding: '6px 14px', fontSize: 12.5, fontWeight: statusFilter === v ? 600 : 400, background: statusFilter === v ? '#0ea5a0' : '#fff', color: statusFilter === v ? '#fff' : '#6b7280', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
            >
              {l}
            </button>
          ))}
        </div>
      </div>

      {/* Invoice table */}
      <div className="card-scroll">
        <table style={{ minWidth: 600 }}>
          <thead>
            <tr>
              <th>Mã đơn</th>
              <th>Giờ tạo</th>
              <th>Thu ngân</th>
              <th>Tổng tiền</th>
              <th>Phương thức TT</th>
              <th>Trạng thái</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(inv => {
              const pm = paymentLabels[inv.payment]
              return (
                <tr key={inv.id}>
                  <td className="mono" style={{ fontWeight: 700, fontSize: 12.5 }}>{inv.id}</td>
                  <td className="mono" style={{ fontSize: 13 }}>{inv.time}</td>
                  <td style={{ fontSize: 13, fontWeight: 500 }}>{inv.cashier}</td>
                  <td className="mono" style={{ fontSize: 13.5, fontWeight: 700, color: inv.status === 'cancelled' ? '#9ca3af' : '#0ea5a0', textDecoration: inv.status === 'cancelled' ? 'line-through' : 'none' }}>
                    {fmt(inv.total)}
                  </td>
                  <td>
                    <span style={{ background: `${pm.color}20`, color: pm.color, padding: '2px 8px', borderRadius: 9999, fontSize: 11.5, fontWeight: 600 }}>
                      {pm.label}
                    </span>
                  </td>
                  <td>
                    {inv.status === 'paid'
                      ? <span className="badge badge-green">✓ Thành công</span>
                      : <span className="badge badge-red">✕ Đã hủy</span>
                    }
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-secondary" style={{ fontSize: 11, padding: '3px 10px' }} onClick={() => setDetailInvoice(inv)}>
                        Chi tiết
                      </button>
                      {inv.status === 'paid' && (
                        <button
                          className="btn btn-danger"
                          style={{ fontSize: 11, padding: '3px 10px' }}
                          onClick={() => setCancelModal({ invoice: inv, reason: '', pin: '', refundStock: true })}
                        >
                          Hủy đơn
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Invoice detail modal */}
      {detailInvoice && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 480, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>{detailInvoice.id}</div>
                <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{detailInvoice.time} · {detailInvoice.cashier}</div>
              </div>
              <button onClick={() => setDetailInvoice(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              {/* Items */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Chi tiết món</div>
                {detailInvoice.items.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px dashed #f3f4f6' }}>
                    <span style={{ fontSize: 13.5, color: '#374151' }}>{item.name}</span>
                    <span className="mono" style={{ fontSize: 13.5, fontWeight: 600 }}>
                      {item.qty > 1 ? `${item.qty} × ` : ''}{fmt(item.price)}
                    </span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, paddingTop: 8 }}>
                  <span style={{ fontSize: 15, fontWeight: 700 }}>Tổng cộng</span>
                  <span className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#0ea5a0' }}>{fmt(detailInvoice.total)}</span>
                </div>
              </div>

              {/* Meta */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {[
                  { label: 'Phương thức TT', value: paymentLabels[detailInvoice.payment].label },
                  { label: 'Trạng thái', value: detailInvoice.status === 'paid' ? '✓ Thành công' : '✕ Đã hủy' },
                ].map(k => (
                  <div key={k.label} style={{ background: '#f8fafc', borderRadius: 7, padding: '10px 12px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3 }}>{k.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{k.value}</div>
                  </div>
                ))}
              </div>

              {detailInvoice.cancelReason && (
                <div style={{ marginTop: 12, background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#991b1b' }}>
                  ✕ <strong>Lý do hủy:</strong> {detailInvoice.cancelReason}
                </div>
              )}
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDetailInvoice(null)}>Đóng</button>
              {detailInvoice.status === 'paid' && (
                <button className="btn btn-danger" onClick={() => { setDetailInvoice(null); setCancelModal({ invoice: detailInvoice, reason: '', pin: '', refundStock: true }) }}>
                  Hủy đơn này
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancel order modal */}
      {cancelModal && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 460, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700, color: '#ef4444' }}>⚠ Hủy đơn / Hoàn tiền</div>
                <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{cancelModal.invoice.id} · {fmt(cancelModal.invoice.total)}</div>
              </div>
              <button onClick={() => setCancelModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 8 }}>* Lý do hủy đơn</label>
                <select
                  value={cancelModal.reason}
                  onChange={e => setCancelModal({ ...cancelModal, reason: e.target.value })}
                  style={{ width: '100%', fontSize: 13 }}
                >
                  <option value="">— Chọn lý do —</option>
                  {cancelReasons.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 8 }}>* Mã PIN quản lý duyệt</label>
                <input
                  type="password"
                  placeholder="Nhập PIN quản lý..."
                  value={cancelModal.pin}
                  onChange={e => setCancelModal({ ...cancelModal, pin: e.target.value })}
                  maxLength={6}
                  style={{ width: '100%', fontSize: 16, letterSpacing: '0.2em', textAlign: 'center' }}
                />
              </div>

              <div style={{ padding: '12px 14px', background: '#f8fafc', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 12, marginBottom: 4 }}>
                <input
                  type="checkbox"
                  id="refundStock"
                  checked={cancelModal.refundStock}
                  onChange={e => setCancelModal({ ...cancelModal, refundStock: e.target.checked })}
                  style={{ width: 16, height: 16, cursor: 'pointer' }}
                />
                <label htmlFor="refundStock" style={{ fontSize: 13.5, color: '#374151', cursor: 'pointer' }}>
                  Hoàn trả nguyên liệu / sản phẩm về kho
                </label>
              </div>
              <div style={{ fontSize: 11.5, color: '#9ca3af', paddingLeft: 28 }}>
                {cancelModal.refundStock ? 'Tồn kho sẽ được cộng lại' : 'Không hoàn trả (nguyên liệu đã dùng)'}
              </div>
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setCancelModal(null)}>Hủy bỏ</button>
              <button
                className="btn btn-danger"
                disabled={!cancelModal.reason || cancelModal.pin.length < 4}
                style={{ opacity: !cancelModal.reason || cancelModal.pin.length < 4 ? 0.5 : 1, cursor: !cancelModal.reason || cancelModal.pin.length < 4 ? 'not-allowed' : 'pointer' }}
                onClick={() => setCancelModal(null)}
              >
                Xác nhận hủy đơn
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
