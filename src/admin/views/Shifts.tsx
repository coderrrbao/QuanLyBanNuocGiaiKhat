import { useState } from 'react'
import NumericInput from '../components/NumericInput'
import { shifts, stores } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

interface Props {
  storeId: number
  storeName: string
}

type CloseModal = {
  shiftId: number
  code: string
  employee: string
  openingBalance: number
  cashRevenue: number
  theoreticalCash: number
  status: 'open' | 'closed'
  transfer: number
  revenue: number
  actualCashExisting: number | null
  discrepancyExisting: number | null
  explanation: string | null
  date: string
  start: string
  end: string
  orders: number
}

export default function Shifts({ storeId, storeName }: Props) {
  const [dateFilter, setDateFilter] = useState('2025-08-11')
  const [closeModal, setCloseModal] = useState<CloseModal | null>(null)
  const [actualCashInput, setActualCashInput] = useState('')
  const [explanation, setExplanation] = useState('')

  const storeShifts = shifts.filter(s => s.storeId === storeId)
  const dateFiltered = dateFilter ? storeShifts.filter(s => s.date === dateFilter) : storeShifts
  const openShifts = storeShifts.filter(s => s.status === 'open')
  const store = stores.find(s => s.id === storeId)

  const actualCash = actualCashInput !== '' ? parseInt(actualCashInput) : null
  const discrepancy = actualCash !== null && closeModal ? actualCash - closeModal.theoreticalCash : null

  const openModal = (s: typeof shifts[0]) => {
    setCloseModal({
      shiftId: s.id,
      code: s.code,
      employee: s.employee,
      openingBalance: s.openingBalance,
      cashRevenue: s.cash,
      theoreticalCash: s.theoreticalCash,
      status: s.status,
      transfer: s.transfer,
      revenue: s.revenue,
      actualCashExisting: s.actualCash,
      discrepancyExisting: s.discrepancy,
      explanation: s.explanation,
      date: s.date,
      start: s.start,
      end: s.end,
      orders: s.orders,
    })
    setActualCashInput('')
    setExplanation('')
  }

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1200 }}>

      {/* Header */}
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Quản lí ca làm</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' as const }}>
            <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>Kiểm két, đối soát và đóng ca</p>
            <span style={{ background: '#ecfdf5', color: '#0ea5a0', fontSize: 11.5, fontWeight: 600, padding: '2px 10px', borderRadius: 9999, border: '1px solid #a7f3d0' }}>
              🏬 {storeName}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const, alignItems: 'center' }}>
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
          <button className="btn btn-secondary" style={{ fontSize: 12 }} onClick={() => setDateFilter('')}>Tất cả</button>
        </div>
      </div>

      {/* Store info bar */}
      {store && (
        <div style={{ background: '#f0fdf4', border: '1px solid #a7f3d0', borderRadius: 8, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' as const }}>
          <span style={{ fontSize: 12, color: '#065f46', fontWeight: 600 }}>🏪 {store.name}</span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>📞 {store.phone}</span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>🕐 {store.openTime} – {store.closeTime}</span>
          <span style={{ fontSize: 12, color: '#6b7280' }}>
            NV: <strong>{store.staff.length > 0 ? store.staff.map(n => n.split(' ').pop()).join(', ') : 'Chưa phân công'}</strong>
          </span>
          <div style={{ display: 'flex', gap: 12, marginLeft: 'auto' }}>
            <span className="mono" style={{ fontSize: 12, color: '#6b7280' }}>{storeShifts.length} ca tổng</span>
            <span className="mono" style={{ fontSize: 12, color: openShifts.length > 0 ? '#f59e0b' : '#9ca3af' }}>{openShifts.length} đang mở</span>
          </div>
        </div>
      )}

      {/* KPI summary — at top for quick overview */}
      {dateFiltered.length > 0 && (
        <div className="shifts-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 16 }}>
          {[
            { label: 'Tổng đơn hàng', value: dateFiltered.reduce((s, x) => s + x.orders, 0).toString() },
            { label: 'Tiền mặt POS', value: fmt(dateFiltered.reduce((s, x) => s + x.cash, 0)) },
            { label: 'Chuyển khoản', value: fmt(dateFiltered.reduce((s, x) => s + x.transfer, 0)) },
            { label: 'Tổng doanh thu', value: fmt(dateFiltered.reduce((s, x) => s + x.revenue, 0)), accent: true },
          ].map(k => (
            <div key={k.label} className="stat-card">
              <div style={{ fontSize: 10.5, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6 }}>{k.label}</div>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700, color: k.accent ? '#0ea5a0' : '#0f1117' }}>{k.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Open shift alerts */}
      {openShifts.map(s => (
        <div key={s.id} style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8, padding: '14px 18px', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' as const }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16 }}>⚠</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: '#92400e' }}>Ca chưa đóng — {s.code}</div>
              <div style={{ fontSize: 13, color: '#92400e', marginTop: 2 }}>
                {s.employee} · {s.start} – {s.end} ({s.date}) · <span className="mono">{s.orders} đơn · {fmt(s.cash)} TM · {fmt(s.transfer)} CK</span>
              </div>
            </div>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, flexShrink: 0 }}>
            <button className="btn btn-secondary" style={{ fontSize: 12 }}>Xem chi tiết</button>
            <button className="btn btn-danger" style={{ fontSize: 12 }} onClick={() => openModal(s)}>
              Đối soát & Đóng ca
            </button>
          </div>
        </div>
      ))}

      {/* Shifts table — collapsed to key columns + detail button */}
      {dateFiltered.length === 0 ? (
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '40px', textAlign: 'center', color: '#9ca3af' }}>
          <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
          <div style={{ fontSize: 14 }}>
            {dateFilter ? `Không có ca nào vào ngày ${dateFilter}` : `Chưa có ca làm nào tại ${storeName}`}
          </div>
        </div>
      ) : (
        <div className="card-scroll shifts-table-wrap">
          <table style={{ minWidth: 540 }}>
            <thead>
              <tr>
                <th>Mã ca & Ngày</th>
                <th>Nhân viên</th>
                <th>Giờ làm</th>
                <th>Doanh thu ca</th>
                <th>Chênh lệch két</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {dateFiltered.map(s => {
                const disc = s.discrepancy
                const discColor = disc === null ? '#9ca3af' : disc === 0 ? '#10b981' : disc > 0 ? '#10b981' : '#ef4444'

                return (
                  <tr key={s.id}>
                    <td>
                      <div className="mono" style={{ fontSize: 11, color: '#9ca3af' }}>{s.code}</div>
                      <div className="mono" style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>{s.date}</div>
                    </td>
                    <td style={{ fontWeight: 500, color: '#0f1117' }}>{s.employee}</td>
                    <td>
                      <span className="mono" style={{ fontSize: 12 }}>{s.start}</span>
                      <span style={{ color: '#d1d5db', margin: '0 4px' }}>→</span>
                      {s.status === 'open'
                        ? <span style={{ fontSize: 11, color: '#10b981', fontWeight: 700, background: '#dcfce7', padding: '1px 6px', borderRadius: 9999 }}>Đang mở</span>
                        : <span className="mono" style={{ fontSize: 12 }}>{s.end}</span>
                      }
                    </td>
                    <td className="mono" style={{ fontSize: 13, fontWeight: 600, color: '#0ea5a0' }}>{fmt(s.revenue)}</td>
                    <td>
                      {disc === null
                        ? <span style={{ fontSize: 12, color: '#9ca3af' }}>Chưa đóng</span>
                        : <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: discColor }}>
                            {disc === 0 ? '±0' : `${disc > 0 ? '+' : ''}${fmt(disc)}`}
                          </span>
                      }
                    </td>
                    <td>
                      {s.status === 'open'
                        ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, color: '#10b981', fontWeight: 700, background: '#dcfce7', padding: '3px 10px', borderRadius: 9999 }}>
                            <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
                            Đang mở
                          </span>
                        : disc !== null && disc !== 0
                          ? <span className="badge badge-yellow">Lệch két</span>
                          : <span className="badge badge-gray">Đã đóng</span>
                      }
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-secondary" style={{ fontSize: 11, padding: '3px 8px' }} onClick={() => openModal(s)}>
                          {s.status === 'open' ? 'Chi tiết & Đóng ca' : 'Chi tiết'}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile card view of shifts (shown on small screens via CSS) */}
      {dateFiltered.length > 0 && (
        <div className="shifts-mobile-cards">
          {dateFiltered.map(s => {
            const disc = s.discrepancy
            const discColor = disc === null ? '#9ca3af' : disc === 0 ? '#10b981' : disc > 0 ? '#10b981' : '#ef4444'
            return (
              <div key={s.id} className="mobile-card-row" style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <span className="mono" style={{ fontSize: 11.5, color: '#9ca3af' }}>{s.code}</span>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f1117', marginTop: 2 }}>{s.employee}</div>
                    <div className="mono" style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{s.date} · {s.start} → {s.status === 'open' ? 'Đang mở' : s.end}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {s.status === 'open' ? (
                      <span style={{ fontSize: 11.5, color: '#10b981', fontWeight: 700, background: '#dcfce7', padding: '2px 8px', borderRadius: 9999 }}>Đang mở</span>
                    ) : (
                      <span className="badge badge-gray">Đã đóng</span>
                    )}
                    {disc !== null && (
                      <div className="mono" style={{ fontSize: 14, fontWeight: 700, color: discColor, marginTop: 4 }}>
                        {disc === 0 ? '±0' : `${disc > 0 ? '+' : ''}${fmt(disc)}`}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 10, paddingTop: 10, borderTop: '1px solid #f3f4f6', flexWrap: 'wrap' as const }}>
                  <div>
                    <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>Tiền mặt</div>
                    <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{fmt(s.cash)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>Chuyển khoản</div>
                    <div className="mono" style={{ fontSize: 13, color: '#6366f1' }}>{fmt(s.transfer)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#9ca3af', fontWeight: 600, textTransform: 'uppercase' }}>Két lý thuyết</div>
                    <div className="mono" style={{ fontSize: 13, fontWeight: 600, color: '#f59e0b' }}>{fmt(s.theoreticalCash)}</div>
                  </div>
                  <div style={{ marginLeft: 'auto' }}>
                    {s.status === 'open' ? (
                      <button className="btn btn-danger" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => openModal(s)}>Đóng ca</button>
                    ) : (
                      <button className="btn btn-secondary" style={{ fontSize: 11, padding: '4px 10px' }}>Biên bản</button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Chi tiết / Đối soát & Đóng ca Modal ── */}
      {closeModal && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 520, maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            {/* Modal header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700 }}>
                    {closeModal.status === 'open' ? '⏰ Đối soát & Đóng ca' : '📋 Chi tiết ca làm'}
                  </h2>
                  <div style={{ fontSize: 12.5, color: '#9ca3af', marginTop: 4 }}>
                    {closeModal.code} · {closeModal.employee} · 🏬 {storeName}
                  </div>
                </div>
                <button onClick={() => setCloseModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#9ca3af', lineHeight: 1 }}>×</button>
              </div>
            </div>

            {/* Modal body */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1 }}>

              {/* Always-visible summary grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
                {[
                  { label: 'Ngày & Giờ', value: `${closeModal.date} · ${closeModal.start} – ${closeModal.status === 'open' ? 'Đang mở' : closeModal.end}` },
                  { label: 'Số đơn hàng', value: `${closeModal.orders} đơn` },
                  { label: 'Két đầu ca', value: fmt(closeModal.openingBalance) },
                  { label: 'Tiền mặt POS', value: fmt(closeModal.cashRevenue) },
                  { label: 'Chuyển khoản', value: fmt(closeModal.transfer) },
                  { label: 'Tổng doanh thu', value: fmt(closeModal.revenue) },
                ].map(k => (
                  <div key={k.label} style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k.label}</div>
                    <div className="mono" style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>{k.value}</div>
                  </div>
                ))}
              </div>

              {/* Closed shift: show existing discrepancy */}
              {closeModal.status === 'closed' && (
                <>
                  <div style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 10, padding: 16, marginBottom: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 12 }}>📊 Kết quả đối soát két</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e5e7eb' }}>
                      <span style={{ fontSize: 13, color: '#6b7280' }}>Két lý thuyết</span>
                      <span className="mono" style={{ fontWeight: 600, color: '#f59e0b' }}>{fmt(closeModal.theoreticalCash)}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px dashed #e5e7eb' }}>
                      <span style={{ fontSize: 13, color: '#6b7280' }}>Két thực đếm</span>
                      <span className="mono" style={{ fontWeight: 600 }}>{closeModal.actualCashExisting !== null ? fmt(closeModal.actualCashExisting) : '—'}</span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0' }}>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>Chênh lệch</span>
                      <span className="mono" style={{ fontSize: 20, fontWeight: 800, color: closeModal.discrepancyExisting === 0 ? '#10b981' : (closeModal.discrepancyExisting ?? 0) < 0 ? '#ef4444' : '#10b981' }}>
                        {closeModal.discrepancyExisting === null ? '—' : closeModal.discrepancyExisting === 0 ? '±0 Khớp' : `${(closeModal.discrepancyExisting ?? 0) > 0 ? '+' : ''}${fmt(closeModal.discrepancyExisting ?? 0)}`}
                      </span>
                    </div>
                  </div>
                  {closeModal.explanation && (
                    <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#92400e' }}>
                      💬 <strong>Giải trình:</strong> {closeModal.explanation}
                    </div>
                  )}
                </>
              )}

              {/* Open shift: closure form */}
              {closeModal.status === 'open' && (
                <>
                  <div style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 10, padding: 18, marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: '#374151', marginBottom: 14 }}>📊 Công thức chốt két tiền mặt</div>
                    {[
                      { label: 'Số dư đầu ca', value: closeModal.openingBalance, color: '#6b7280' },
                      { label: '+ Tiền mặt bán trong ca (POS)', value: closeModal.cashRevenue, color: '#0ea5a0' },
                    ].map(row => (
                      <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px dashed #e5e7eb' }}>
                        <span style={{ fontSize: 13, color: '#6b7280' }}>{row.label}</span>
                        <span className="mono" style={{ fontSize: 14, fontWeight: 600, color: row.color }}>{fmt(row.value)}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, padding: '10px 0' }}>
                      <span style={{ fontSize: 14, fontWeight: 700 }}>= Két lý thuyết</span>
                      <span className="mono" style={{ fontSize: 18, fontWeight: 800, color: '#f59e0b' }}>{fmt(closeModal.theoreticalCash)}</span>
                    </div>
                  </div>

                  <div style={{ marginBottom: 20 }}>
                    <label style={{ fontSize: 13, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 8 }}>
                      💵 Nhập số tiền mặt thực tế trong hộc sau khi đếm
                    </label>
                    <NumericInput
                      value={actualCashInput}
                      onChange={e => setActualCashInput(e.target.value)}
                      placeholder="VD: 2290000"
                      style={{ width: '100%', fontSize: 18, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, padding: '12px 14px', textAlign: 'right', borderColor: actualCash !== null ? (discrepancy === 0 ? '#10b981' : discrepancy! < 0 ? '#ef4444' : '#10b981') : '#e5e7eb' }}
                      autoFocus
                    />
                  </div>

                  {actualCash !== null && discrepancy !== null && (
                    <div style={{ background: discrepancy === 0 ? '#f0fdf4' : discrepancy < 0 ? '#fef2f2' : '#f0fdf4', border: `2px solid ${discrepancy === 0 ? '#86efac' : discrepancy < 0 ? '#fca5a5' : '#86efac'}`, borderRadius: 10, padding: 18, marginBottom: 16 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>
                            {discrepancy === 0 ? '✓ Két khớp hoàn toàn' : discrepancy < 0 ? '⚠ Két thiếu tiền' : '✓ Két thừa tiền'}
                          </div>
                          <div style={{ fontSize: 12, color: '#9ca3af' }}>
                            Lý thuyết {fmt(closeModal.theoreticalCash)} — Thực tế {fmt(actualCash)}
                          </div>
                        </div>
                        <div className="mono" style={{ fontSize: 28, fontWeight: 800, color: discrepancy === 0 ? '#10b981' : discrepancy < 0 ? '#ef4444' : '#10b981' }}>
                          {discrepancy === 0 ? '±0' : `${discrepancy > 0 ? '+' : ''}${fmt(discrepancy)}`}
                        </div>
                      </div>
                    </div>
                  )}

                  {discrepancy !== null && discrepancy !== 0 && (
                    <div>
                      <label style={{ fontSize: 13, fontWeight: 600, color: '#ef4444', display: 'block', marginBottom: 6 }}>
                        * Bắt buộc: Giải trình lý do chênh lệch
                      </label>
                      <textarea
                        value={explanation}
                        onChange={e => setExplanation(e.target.value)}
                        placeholder="VD: Khách trả nhầm mệnh giá, tiền lẻ thiếu do thối không đủ..."
                        rows={3}
                        style={{ width: '100%', resize: 'vertical', borderColor: explanation ? '#e5e7eb' : '#fca5a5' }}
                      />
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
              <button className="btn btn-secondary" onClick={() => setCloseModal(null)}>
                {closeModal.status === 'closed' ? 'Đóng' : 'Hủy'}
              </button>
              {closeModal.status === 'open' && (
                <button
                  className="btn btn-danger"
                  disabled={actualCash === null || (discrepancy !== 0 && !explanation.trim())}
                  style={{ opacity: actualCash === null || (discrepancy !== 0 && !explanation.trim()) ? 0.5 : 1, cursor: actualCash === null || (discrepancy !== 0 && !explanation.trim()) ? 'not-allowed' : 'pointer' }}
                  onClick={() => setCloseModal(null)}
                >
                  Xác nhận đóng ca & Ghi nhận
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}
