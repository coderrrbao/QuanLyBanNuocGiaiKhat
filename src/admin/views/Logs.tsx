import { useState } from 'react'

type LogType = 'danger' | 'warning' | 'info'

interface LogEntry {
  time: string
  user: string
  action: string
  detail: string
  type: LogType
  aiScore?: number
  posId?: string
}

const logs: LogEntry[] = [
  { time: '14:45:12', user: 'Trần Văn Minh', action: 'Nhập sai PIN', detail: 'Lần 3 – hệ thống khóa 30 giây', type: 'danger', posId: 'POS-02' },
  { time: '14:22:08', user: 'Nguyễn Thị Lan', action: 'Hủy đơn hàng', detail: 'Hóa đơn #0842 – lý do: khách đổi ý', type: 'warning', posId: 'POS-01' },
  { time: '13:50:34', user: 'Nguyễn Thị Lan', action: 'Quét mặt vào ca', detail: 'Ca sáng 07:00–15:00', type: 'info', aiScore: 98.5, posId: 'POS-01' },
  { time: '13:45:00', user: 'Trần Văn Minh', action: 'Nhập sai PIN', detail: 'Lần 1', type: 'warning', posId: 'POS-02' },
  { time: '11:30:22', user: 'Nguyễn Thị Lan', action: 'Báo hao hụt', detail: 'Cam tươi 0.5kg – rơi vỡ', type: 'warning', posId: 'POS-01' },
  { time: '10:15:44', user: 'Lê Thị Hoa', action: 'Kết thúc ca', detail: 'Ca sáng – tổng: 3.100.000₫ / 86 đơn', type: 'info', posId: 'POS-01' },
  { time: '08:10:05', user: 'Trần Văn Minh', action: 'Quét mặt vào ca', detail: 'Ca sáng 07:00–15:00', type: 'info', aiScore: 64.2, posId: 'POS-02' },
  { time: '07:02:11', user: 'Lê Thị Hoa', action: 'Quét mặt vào ca', detail: 'Ca sáng 07:00–15:00', type: 'info', aiScore: 96.1, posId: 'POS-01' },
  { time: '06:58:03', user: 'Chủ quán', action: 'Mở kho', detail: 'Bàn giao nguyên liệu đầu ngày', type: 'info' },
]

const typeLabel: Record<LogType, string> = { danger: 'Nguy hiểm', warning: 'Cảnh báo', info: 'Thông tin' }
const typeClass: Record<LogType, string> = { danger: 'badge-red', warning: 'badge-yellow', info: 'badge-blue' }

interface AiFaceModal { entry: LogEntry }

export default function Logs() {
  const [aiModal, setAiModal] = useState<AiFaceModal | null>(null)
  const [typeFilter, setTypeFilter] = useState('all')
  const [userFilter, setUserFilter] = useState('all')

  const filtered = logs.filter(l => {
    if (typeFilter === 'warning' && l.type === 'info') return false
    if (typeFilter === 'danger' && l.type !== 'danger') return false
    if (userFilter !== 'all' && l.user !== userFilter) return false
    return true
  })

  const uniqueUsers = Array.from(new Set(logs.map(l => l.user)))

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1080 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Log hệ thống</h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>Toàn bộ tương tác của nhân viên với hệ thống POS</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
          <input type="date" defaultValue="2025-08-11" />
          <select value={userFilter} onChange={e => setUserFilter(e.target.value)}>
            <option value="all">Tất cả nhân viên</option>
            {uniqueUsers.map(u => <option key={u} value={u}>{u}</option>)}
          </select>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="all">Tất cả loại</option>
            <option value="warning">Cảnh báo trở lên</option>
            <option value="danger">Chỉ nguy hiểm</option>
          </select>
        </div>
      </div>

      {/* Table view — hidden on mobile via CSS */}
      <div className="card-scroll log-table-wrap">
        <table style={{ minWidth: 720 }}>
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Nhân viên</th>
              <th>Hành động</th>
              <th>Chi tiết</th>
              <th>Xác thực AI</th>
              <th>Mức độ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((l, i) => (
              <tr key={i}>
                <td className="mono" style={{ fontSize: 12 }}>{l.time}</td>
                <td style={{ fontWeight: 500 }}>{l.user}</td>
                <td style={{ fontSize: 13.5, color: '#0f1117' }}>{l.action}</td>
                <td style={{ fontSize: 12.5, color: '#6b7280' }}>{l.detail}</td>
                <td>
                  {l.aiScore !== undefined ? (
                    <button
                      onClick={() => setAiModal({ entry: l })}
                      style={{
                        display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px',
                        borderRadius: 6, fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
                        background: l.aiScore >= 80 ? '#ecfdf5' : '#fef3c7',
                        color: l.aiScore >= 80 ? '#065f46' : '#92400e',
                        border: `1.5px solid ${l.aiScore >= 80 ? '#6ee7b7' : '#fcd34d'}`,
                      }}
                    >
                      <span>{l.aiScore >= 80 ? '✓' : '⚠'}</span>
                      <span className="mono">AI: {l.aiScore}%</span>
                    </button>
                  ) : (
                    <span style={{ color: '#d1d5db', fontSize: 13 }}>—</span>
                  )}
                </td>
                <td><span className={`badge ${typeClass[l.type]}`}>{typeLabel[l.type]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Card view — shown on mobile via CSS */}
      <div className="log-card-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.map((l, i) => (
          <div key={i} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
              <div style={{ paddingTop: 3, flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: l.type === 'danger' ? '#ef4444' : l.type === 'warning' ? '#f59e0b' : '#3b82f6', display: 'inline-block' }} />
                <span className="mono" style={{ fontSize: 9.5, color: '#9ca3af', letterSpacing: '-0.01em' }}>{l.time}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' as const }}>
                  <div>
                    <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f1117' }}>{l.action}</span>
                    {l.posId && <span className="mono" style={{ fontSize: 10.5, color: '#c4b5fd', marginLeft: 8 }}>{l.posId}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
                    {l.aiScore !== undefined && (
                      <button
                        onClick={() => setAiModal({ entry: l })}
                        style={{
                          display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px',
                          borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                          background: l.aiScore >= 80 ? '#ecfdf5' : '#fef3c7',
                          color: l.aiScore >= 80 ? '#065f46' : '#92400e',
                          border: `1.5px solid ${l.aiScore >= 80 ? '#6ee7b7' : '#fcd34d'}`,
                        }}
                      >
                        <span>{l.aiScore >= 80 ? '✓' : '⚠'}</span>
                        <span className="mono">AI: {l.aiScore}%</span>
                      </button>
                    )}
                    <span className={`badge ${typeClass[l.type]}`} style={{ fontSize: 11 }}>{typeLabel[l.type]}</span>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>{l.user} · {l.detail}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* AI Face Recognition Modal */}
      {aiModal && (
        <div className="modal-backdrop">
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 480, maxHeight: '92vh', display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #f3f4f6', flexShrink: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Xác thực khuôn mặt AI</h2>
                  <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>
                    {aiModal.entry.user} · {aiModal.entry.time} · {aiModal.entry.posId ?? 'POS-01'}
                  </div>
                </div>
                <button onClick={() => setAiModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#9ca3af' }}>×</button>
              </div>
            </div>

            <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1 }}>
              {/* Photo comparison */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
                {[
                  { label: 'Ảnh hồ sơ', dark: false, icon: '👤', sub: aiModal.entry.user },
                  { label: 'Ảnh quét tại quầy', dark: true, icon: '📷', sub: 'Webcam POS' },
                ].map(p => (
                  <div key={p.label} style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>{p.label}</div>
                    <div style={{ paddingBottom: '100%', position: 'relative', background: p.dark ? '#0f1117' : '#f1f5f9', borderRadius: 10, border: `1.5px solid ${aiModal.entry.aiScore! >= 80 ? '#6ee7b7' : '#fcd34d'}` }}>
                      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                        <div style={{ width: 52, height: 52, borderRadius: '50%', border: `2.5px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, background: p.dark ? 'rgba(255,255,255,0.05)' : '#e2e8f0' }}>
                          {p.icon}
                        </div>
                        <span style={{ fontSize: 10.5, color: p.dark ? '#9ca3af' : '#6b7280' }}>{p.sub}</span>
                      </div>
                      {/* Corner detection brackets */}
                      {p.dark && (
                        <>
                          <div style={{ position: 'absolute', top: 10, left: 10, width: 14, height: 14, borderTop: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}`, borderLeft: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}` }} />
                          <div style={{ position: 'absolute', top: 10, right: 10, width: 14, height: 14, borderTop: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}`, borderRight: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}` }} />
                          <div style={{ position: 'absolute', bottom: 10, left: 10, width: 14, height: 14, borderBottom: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}`, borderLeft: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}` }} />
                          <div style={{ position: 'absolute', bottom: 10, right: 10, width: 14, height: 14, borderBottom: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}`, borderRight: `2px solid ${aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b'}` }} />
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Confidence score bar */}
              <div style={{ background: '#f8fafc', borderRadius: 10, padding: '16px 18px', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>Điểm khớp khuôn mặt</span>
                  <span className="mono" style={{ fontSize: 22, fontWeight: 800, color: aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b' }}>
                    {aiModal.entry.aiScore}%
                  </span>
                </div>
                <div style={{ background: '#e5e7eb', borderRadius: 9999, height: 10, overflow: 'hidden' }}>
                  <div style={{
                    height: '100%', borderRadius: 9999, width: `${aiModal.entry.aiScore}%`,
                    background: aiModal.entry.aiScore! >= 80
                      ? 'linear-gradient(90deg, #10b981, #0ea5a0)'
                      : 'linear-gradient(90deg, #f59e0b, #ef4444)',
                  }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 10.5, color: '#9ca3af' }}>
                  <span>0%</span>
                  <span>Ngưỡng xác thực: 80%</span>
                  <span>100%</span>
                </div>
              </div>

              {/* Detail rows */}
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {[
                  { label: 'Kết quả xác thực', value: aiModal.entry.aiScore! >= 80 ? '✓ Khớp — Cho phép vào ca' : '⚠ Không chắc chắn — Cần xác minh thêm', color: aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b' },
                  { label: 'Kiểm tra sống (Liveness)', value: aiModal.entry.aiScore! >= 80 ? '✓ Người thật — Passed' : '⚠ Cần kiểm tra lại', color: aiModal.entry.aiScore! >= 80 ? '#10b981' : '#f59e0b' },
                  { label: 'Thời gian quét', value: aiModal.entry.time, color: '#374151' },
                  { label: 'Thiết bị', value: aiModal.entry.posId ?? 'POS-01', color: '#374151' },
                  { label: 'Model AI', value: 'FaceNet v2.3 · Local inference', color: '#6b7280' },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 0', borderBottom: '1px solid #f3f4f6' }}>
                    <span style={{ fontSize: 13, color: '#6b7280' }}>{row.label}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: row.color }}>{row.value}</span>
                  </div>
                ))}
              </div>

              {aiModal.entry.aiScore! < 80 && (
                <div style={{ marginTop: 14, background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 8, padding: '12px 14px', fontSize: 13, color: '#92400e' }}>
                  <strong>Lưu ý:</strong> Điểm khớp dưới ngưỡng an toàn (80%). Hệ thống đã yêu cầu nhân viên xác minh lại bằng PIN.
                </div>
              )}
            </div>

            <div style={{ padding: '14px 22px', borderTop: '1px solid #f3f4f6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <span className="mono" style={{ fontSize: 11, color: '#d1d5db' }}>LOG-AI-{String(aiModal.entry.aiScore! * 100).replace('.', '')}</span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary" style={{ fontSize: 12 }}>↓ Xuất báo cáo</button>
                <button className="btn btn-primary" onClick={() => setAiModal(null)}>Đóng</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
