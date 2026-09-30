import { useState } from 'react'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

const posRecords = [
  {
    id: '#WH-012', date: '2025-08-11', time: '22:01', shift: '#SH-004', pos: 'POS-01',
    type: 'close' as const, employee: 'Nguyễn Thị Lan', branch: 'CN-01',
    wasteItems: 2, totalWaste: 38000,
    items: [
      { name: 'Sữa đặc', unit: 'lon', opening: 15, received: 3, theoretical: 14.2, actual: 14.1, diff: -0.1, diffPct: 0.7, cost: 22000 },
      { name: 'Cam tươi', unit: 'kg', opening: 8, received: 1, theoretical: 5.8, actual: 5.3, diff: -0.5, diffPct: 8.6, cost: 25000 },
      { name: 'Trà đào', unit: 'gói', opening: 10, received: 2, theoretical: 9.1, actual: 9.0, diff: -0.1, diffPct: 1.1, cost: 85000 },
    ],
    explanation: 'Cam bị rơi vỡ 0.5kg lúc 20h, có hình ảnh đính kèm.'
  },
  {
    id: '#WH-011', date: '2025-08-10', time: '14:30', shift: '#SH-005', pos: 'POS-02',
    type: 'open' as const, employee: 'Trần Văn Minh', branch: 'CN-01',
    wasteItems: 5, totalWaste: 142000,
    items: [
      { name: 'Cà phê rang xay', unit: 'kg', opening: 3, received: 0, theoretical: 1.9, actual: 1.5, diff: -0.4, diffPct: 21.0, cost: 180000 },
      { name: 'Đường cát', unit: 'kg', opening: 12, received: 2, theoretical: 9.7, actual: 9.4, diff: -0.3, diffPct: 3.1, cost: 18000 },
    ],
    explanation: 'Cà phê đổ vỡ do sự cố máy xay lúc đầu ca.'
  },
  {
    id: '#WH-010', date: '2025-08-09', time: '22:05', shift: '#SH-007', pos: 'POS-03',
    type: 'close' as const, employee: 'Lê Thị Hoa', branch: 'CN-02',
    wasteItems: 0, totalWaste: 0,
    items: [
      { name: 'Trân châu đen', unit: 'kg', opening: 2, received: 0.5, theoretical: 1.3, actual: 1.3, diff: 0, diffPct: 0, cost: 55000 },
    ],
    explanation: ''
  },
]

type TimeFilter = 'today' | 'yesterday' | '7d' | 'custom'
type SessionFilter = 'all' | 'open' | 'close'

export default function WIPHandover({ storeName = 'Cơ sở 1' }: { storeName?: string }) {
  const [branchFilter, setBranchFilter] = useState('all')
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('today')
  const [sessionFilter, setSessionFilter] = useState<SessionFilter>('all')
  const [detailRecord, setDetailRecord] = useState<(typeof posRecords)[0] | null>(null)

  const filtered = posRecords.filter(r => {
    if (branchFilter !== 'all' && r.branch !== branchFilter) return false
    if (sessionFilter !== 'all' && r.type !== sessionFilter) return false
    return true
  })

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1200 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Bàn giao quầy & Hao hụt ca</h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '4px 0 0' }}>
            Dữ liệu bàn giao tự động đồng bộ từ máy POS — chỉ đọc (Read-only)
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 12, color: '#10b981', fontWeight: 600, background: '#f0fdf4', border: '1px solid #a7f3d0', padding: '5px 12px', borderRadius: 9999 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#10b981', display: 'inline-block' }} />
          Đang đồng bộ từ POS
        </div>
      </div>

      {/* Bộ lọc */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24, flexWrap: 'wrap' as const, alignItems: 'center', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '12px 16px' }}>
        <select value={branchFilter} onChange={e => setBranchFilter(e.target.value)} style={{ fontSize: 13 }}>
          <option value="all">Tất cả cơ sở</option>
          <option value="CN-01">Cơ sở 1 — CN-01</option>
          <option value="CN-02">Cơ sở 2 — CN-02</option>
        </select>

        <div style={{ display: 'flex', gap: 3 }}>
          {([['today', 'Hôm nay'], ['yesterday', 'Hôm qua'], ['7d', '7 ngày qua'], ['custom', 'Tùy chọn']] as const).map(([v, l]) => (
            <button
              key={v}
              onClick={() => setTimeFilter(v)}
              style={{ padding: '5px 11px', fontSize: 12, fontWeight: timeFilter === v ? 600 : 400, background: timeFilter === v ? '#0ea5a0' : '#f4f6f8', color: timeFilter === v ? '#fff' : '#6b7280', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit' }}
            >{l}</button>
          ))}
        </div>

        <select value={sessionFilter} onChange={e => setSessionFilter(e.target.value as SessionFilter)} style={{ fontSize: 13 }}>
          <option value="all">Tất cả loại phiên</option>
          <option value="open">Bàn giao đầu ngày (Mở ca)</option>
          <option value="close">Bàn giao chốt ca (Đóng ca)</option>
        </select>
      </div>

      {/* Thông báo nghiệp vụ */}
      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 16px', marginBottom: 20, fontSize: 13, color: '#1e40af' }}>
        ℹ️ Nhân viên thực hiện bàn giao trực tiếp trên máy POS tại quán. Màn hình này chỉ hiển thị dữ liệu tự động đồng bộ từ POS — không cần nhập liệu thủ công.
      </div>

      {/* Bảng lịch sử từ POS */}
      <div className="card">
        <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>📋 Lịch sử bàn giao từ POS</div>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>{filtered.length} biên bản</span>
        </div>
        <div className="table-scroll">
          <table style={{ minWidth: 900 }}>
            <thead>
              <tr>
                <th>Mã phiếu</th>
                <th>Thời gian & Ngày</th>
                <th>Ca làm & POS</th>
                <th>Loại bàn giao</th>
                <th>Nhân viên</th>
                <th>Mặt hàng hao hụt</th>
                <th>Tổng thiệt hại</th>
                <th>Trạng thái</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => (
                <tr key={r.id}>
                  <td className="mono" style={{ fontSize: 11.5, color: '#6b7280' }}>{r.id}</td>
                  <td>
                    <div className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{r.time}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>{r.date}</div>
                  </td>
                  <td>
                    <div className="mono" style={{ fontSize: 12 }}>{r.shift}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 1 }}>{r.pos} · {r.branch}</div>
                  </td>
                  <td>
                    {r.type === 'open'
                      ? <span style={{ background: '#eff6ff', color: '#1e40af', padding: '2px 9px', borderRadius: 9999, fontSize: 11.5, fontWeight: 600, border: '1px solid #bfdbfe' }}>🌅 Đầu ngày / Mở ca</span>
                      : <span style={{ background: '#f5f3ff', color: '#6d28d9', padding: '2px 9px', borderRadius: 9999, fontSize: 11.5, fontWeight: 600, border: '1px solid #ddd6fe' }}>🌙 Chốt ca / Đóng ca</span>
                    }
                  </td>
                  <td style={{ fontWeight: 500, fontSize: 13 }}>{r.employee}</td>
                  <td>
                    {r.wasteItems > 0
                      ? <span style={{ color: '#ef4444', fontWeight: 600, fontSize: 12 }}>⚠ {r.wasteItems} mặt hàng lệch &gt; 5%</span>
                      : <span style={{ color: '#10b981', fontSize: 12 }}>✓ Khớp định mức</span>
                    }
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: r.totalWaste > 0 ? '#ef4444' : '#10b981', fontSize: 13 }}>
                    {r.totalWaste > 0 ? fmt(r.totalWaste) : 'Không hao hụt'}
                  </td>
                  <td>
                    <span className="badge badge-green">✓ Đã ghi nhận</span>
                  </td>
                  <td>
                    <button className="btn btn-secondary" style={{ fontSize: 11, padding: '4px 10px' }} onClick={() => setDetailRecord(r)}>
                      Xem chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal chi tiết biên bản */}
      {detailRecord && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 680, maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>Chi tiết biên bản bàn giao ca từ POS</div>
                <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>{detailRecord.id} · {detailRecord.date} {detailRecord.time} · {detailRecord.pos} · {detailRecord.branch}</div>
              </div>
              <button onClick={() => setDetailRecord(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 22, color: '#9ca3af' }}>×</button>
            </div>
            <div style={{ padding: '20px 24px' }}>
              {/* Header info */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginBottom: 20 }}>
                {[
                  { label: 'Nhân viên', value: detailRecord.employee },
                  { label: 'Loại phiên', value: detailRecord.type === 'open' ? 'Mở ca / Đầu ngày' : 'Đóng ca / Chốt ca' },
                  { label: 'Máy POS', value: detailRecord.pos },
                  { label: 'Mã ca', value: detailRecord.shift },
                  { label: 'Ngày bàn giao', value: detailRecord.date },
                  { label: 'Giờ chốt', value: detailRecord.time },
                ].map(k => (
                  <div key={k.label} style={{ background: '#f8fafc', borderRadius: 7, padding: '10px 12px' }}>
                    <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 3, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{k.label}</div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#0f1117' }}>{k.value}</div>
                  </div>
                ))}
              </div>

              {/* Bảng chi tiết nguyên liệu */}
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0f1117', marginBottom: 10 }}>Bảng chi tiết nguyên liệu</div>
              <div style={{ overflowX: 'auto', marginBottom: 16 }}>
                <table style={{ minWidth: 600, width: '100%', borderCollapse: 'collapse', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
                  <thead style={{ background: '#f8fafc' }}>
                    <tr>
                      {['Nguyên liệu', 'Tồn đầu + Nhận', 'Tiêu hao lý thuyết', 'Thực tế NV đếm', 'Chênh lệch', 'Đánh giá'].map(h => (
                        <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 10.5, color: '#9ca3af', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {detailRecord.items.map(item => (
                      <tr key={item.name} style={{ borderBottom: '1px solid #f3f4f6', background: item.diffPct > 5 ? '#fef2f2' : 'transparent' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 600, fontSize: 13 }}>{item.name} <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 400 }}>({item.unit})</span></td>
                        <td style={{ padding: '10px 12px' }}>
                          <span className="mono" style={{ fontSize: 12 }}>{item.opening + item.received} {item.unit}</span>
                          <div style={{ fontSize: 10, color: '#9ca3af' }}>Đầu {item.opening} + Nhận {item.received}</div>
                        </td>
                        <td className="mono" style={{ padding: '10px 12px', fontSize: 12.5, fontWeight: 600 }}>{item.theoretical} {item.unit}</td>
                        <td className="mono" style={{ padding: '10px 12px', fontSize: 12.5 }}>{item.actual} {item.unit}</td>
                        <td style={{ padding: '10px 12px' }}>
                          <span className="mono" style={{ fontSize: 13, fontWeight: 700, color: item.diffPct > 5 ? '#ef4444' : '#10b981' }}>
                            {item.diff > 0 ? '+' : ''}{item.diff.toFixed(2)}
                          </span>
                          <div style={{ fontSize: 10.5, color: item.diffPct > 5 ? '#ef4444' : '#9ca3af', marginTop: 1 }}>
                            {item.diffPct.toFixed(1)}% hao hụt
                          </div>
                        </td>
                        <td style={{ padding: '10px 12px' }}>
                          {item.diffPct > 5
                            ? <span style={{ color: '#ef4444', fontSize: 11.5, fontWeight: 700 }}>⚠ Vượt ngưỡng</span>
                            : <span style={{ color: '#10b981', fontSize: 11.5 }}>✓ Đạt</span>
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Giải trình nhân viên */}
              {detailRecord.explanation && (
                <div style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8, padding: '12px 14px' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#92400e', marginBottom: 4 }}>💬 Giải trình từ nhân viên (nhập trực tiếp trên POS)</div>
                  <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.6 }}>{detailRecord.explanation}</div>
                </div>
              )}
            </div>
            <div style={{ padding: '16px 24px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDetailRecord(null)}>Đóng</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
