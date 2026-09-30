import { useState } from 'react'
import { ingredients, shopInventory } from '../data/mockData'

type TransferLog = {
  id: number
  storeId: number
  date: string
  shift: string
  employee: string
  type: 'transferIn' | 'transferOut' | 'expired' | 'disposed'
  items: { name: string; qty: number; unit: string; note?: string }[]
  confirmed: boolean
}

const mockLogs: TransferLog[] = [
  {
    id: 1, storeId: 2, date: '2025-08-11', shift: 'Ca sáng', employee: 'Nguyễn Thị Lan',
    type: 'transferIn',
    items: [
      { name: 'Cam tươi', qty: 10, unit: 'kg' },
      { name: 'Đường cát', qty: 3, unit: 'kg' },
      { name: 'Trân châu đen', qty: 1, unit: 'kg' },
      { name: 'Sữa đặc', qty: 6, unit: 'lon' },
    ],
    confirmed: true,
  },
  {
    id: 2, storeId: 2, date: '2025-08-11', shift: 'Cuối ca sáng', employee: 'Nguyễn Thị Lan',
    type: 'transferOut',
    items: [
      { name: 'Cam tươi', qty: 3.2, unit: 'kg', note: 'Còn dư' },
      { name: 'Đường cát', qty: 0.8, unit: 'kg', note: 'Còn dư' },
    ],
    confirmed: true,
  },
  {
    id: 3, storeId: 2, date: '2025-08-11', shift: 'Ca chiều', employee: 'Trần Văn Minh',
    type: 'transferIn',
    items: [
      { name: 'Cam tươi', qty: 8, unit: 'kg' },
      { name: 'Bơ', qty: 3, unit: 'kg' },
      { name: 'Cà phê rang xay', qty: 0.5, unit: 'kg' },
    ],
    confirmed: false,
  },
  {
    id: 4, storeId: 3, date: '2025-08-11', shift: 'Ca sáng', employee: 'Lê Thị Hoa',
    type: 'transferIn',
    items: [
      { name: 'Cam tươi', qty: 6, unit: 'kg' },
      { name: 'Trà đào', qty: 2, unit: 'gói' },
      { name: 'Sữa đặc', qty: 4, unit: 'lon' },
    ],
    confirmed: true,
  },
  {
    id: 5, storeId: 3, date: '2025-08-10', shift: 'Cuối ngày', employee: 'Lê Thị Hoa',
    type: 'expired',
    items: [
      { name: 'Sinh tố bơ (đã pha)', qty: 1, unit: 'ly', note: 'Pha dư cuối ca' },
    ],
    confirmed: true,
  },
  {
    id: 6, storeId: 2, date: '2025-08-10', shift: 'Cuối ngày', employee: 'Nguyễn Thị Lan',
    type: 'expired',
    items: [
      { name: 'Sinh tố bơ (đã pha)', qty: 2, unit: 'ly', note: 'Pha dư cuối ca, không bán được' },
      { name: 'Nước cam tươi (đã pha)', qty: 1, unit: 'ly', note: 'Quá 2 giờ' },
    ],
    confirmed: true,
  },
]

const typeConfig = {
  transferIn:  { label: 'Nhập vào kho quán', color: '#0ea5a0', bg: '#ccfbf1', icon: '↓' },
  transferOut: { label: 'Trả về kho tổng', color: '#6366f1', bg: '#e0e7ff', icon: '↑' },
  expired:      { label: 'Hủy hết hạn / dư', color: '#ef4444', bg: '#fee2e2', icon: '✕' },
  disposed:     { label: 'Hủy hỏng', color: '#f59e0b', bg: '#fef3c7', icon: '⚠' },
}

interface Props {
  storeId: number
  storeName: string
}

export default function ShopTransfer({ storeId, storeName }: Props) {
  const [activeTab, setActiveTab] = useState<'stock' | 'log' | 'newTransfer' | 'newDispose'>('stock')
  const [filterType, setFilterType] = useState<string>('all')
  const [expanded, setExpanded] = useState<number | null>(null)
  const [newRows, setNewRows] = useState([{ name: '', qty: '', unit: '', note: '' }])
  const [disposeRows, setDisposeRows] = useState([{ name: '', qty: '', unit: '', reason: '' }])

  const storeLogs = mockLogs.filter(l => l.storeId === storeId)
  const filtered = filterType === 'all' ? storeLogs : storeLogs.filter(l => l.type === filterType)
  const pending = storeLogs.filter(l => !l.confirmed)

  // Per-store inventory
  const storeStock = shopInventory.filter(si => si.storeId === storeId)
  const getStock = (ingredientId: number) => storeStock.find(si => si.ingredientId === ingredientId)?.stock ?? 0

  const addRow = (setter: typeof setNewRows) =>
    setter(r => [...r, { name: '', qty: '', unit: '', note: '' }])

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1050 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Kho quán — Nhập / Trả / Hủy</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>Theo dõi nguyên liệu nhân viên đưa vào quầy, trả về kho tổng, và hủy hàng</p>
            <span style={{ background: '#ecfdf5', color: '#0ea5a0', fontSize: 11.5, fontWeight: 600, padding: '2px 10px', borderRadius: 9999, border: '1px solid #a7f3d0', whiteSpace: 'nowrap' }}>
              🏪 {storeName}
            </span>
          </div>
        </div>
      </div>

      {/* Pending confirmations */}
      {pending.map(l => (
        <div key={l.id} style={{ background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8, padding: '12px 16px', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 18 }}>⏳</span>
          <div style={{ flex: 1 }}>
            <span style={{ fontWeight: 600, fontSize: 13.5 }}>Chờ xác nhận: </span>
            <span style={{ fontSize: 13 }}>
              {l.employee} — {typeConfig[l.type].label} ({l.shift}, {l.date}) — {l.items.length} mặt hàng
            </span>
          </div>
          <button className="btn btn-primary" style={{ fontSize: 12 }}>Xác nhận</button>
          <button className="btn btn-secondary" style={{ fontSize: 12 }}>Chỉnh sửa</button>
        </div>
      ))}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 20 }}>
        {([
          ['stock', 'Tồn kho quán'],
          ['log', 'Lịch sử giao nhận'],
          ['newTransfer', '+ Nhập / Trả kho'],
          ['newDispose', '+ Báo hủy hàng'],
        ] as const).map(([t, label]) => (
          <button key={t} onClick={() => setActiveTab(t)} style={{ padding: '8px 16px', fontSize: 13.5, fontWeight: activeTab === t ? 600 : 400, color: activeTab === t ? '#0ea5a0' : '#6b7280', background: 'none', border: 'none', borderBottom: activeTab === t ? '2px solid #0ea5a0' : '2px solid transparent', cursor: 'pointer', marginBottom: -1, fontFamily: 'inherit', whiteSpace: 'nowrap' }}>
            {label}
          </button>
        ))}
      </div>

      {/* STOCK TAB */}
      {activeTab === 'stock' && (
        <>
          {ingredients.filter(i => getStock(i.id) <= i.minLevel).map(i => (
            <div key={i.id} style={{ background: '#fee2e2', border: '1px solid #ef4444', borderRadius: 6, padding: '8px 14px', marginBottom: 8, fontSize: 13, color: '#991b1b', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>⚠</span>
              <strong>{i.name}</strong> sắp hết tại {storeName} — còn {getStock(i.id)} {i.unit} (tối thiểu: {i.minLevel} {i.unit})
            </div>
          ))}
          <div className="card-scroll">
            <table style={{ minWidth: 580 }}>
              <thead>
                <tr>
                  <th>Nguyên liệu</th>
                  <th>ĐVT</th>
                  <th>Tồn kho quán</th>
                  <th>Tồn kho tổng</th>
                  <th>Mức tối thiểu</th>
                  <th>Trạng thái</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {ingredients.map(i => {
                  const stock = getStock(i.id)
                  const isLow = stock <= i.minLevel
                  return (
                    <tr key={i.id}>
                      <td style={{ fontWeight: 500, color: '#0f1117' }}>{i.name}</td>
                      <td style={{ color: '#9ca3af', fontSize: 12 }}>{i.unit}</td>
                      <td>
                        <span className="mono" style={{ fontWeight: 600, color: isLow ? '#ef4444' : '#0f1117' }}>{stock}</span>
                        <span style={{ color: '#9ca3af', fontSize: 12, marginLeft: 4 }}>{i.unit}</span>
                      </td>
                      <td className="mono" style={{ color: '#9ca3af', fontSize: 12 }}>{i.warehouseStock}</td>
                      <td className="mono" style={{ color: '#9ca3af', fontSize: 12 }}>{i.minLevel}</td>
                      <td>
                        <span className={`badge ${isLow ? 'badge-red' : 'badge-green'}`}>
                          {isLow ? 'Sắp hết' : 'Bình thường'}
                        </span>
                      </td>
                      <td>
                        <button className="btn btn-secondary" style={{ fontSize: 11, padding: '4px 8px' }}>Yêu cầu nhập</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* LOG TAB */}
      {activeTab === 'log' && (
        <>
          <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap' }}>
            {[['all', 'Tất cả'], ...Object.entries(typeConfig).map(([k, v]) => [k, v.label])].map(([k, label]) => (
              <button key={k} onClick={() => setFilterType(k)} style={{ padding: '5px 12px', fontSize: 12.5, fontWeight: filterType === k ? 600 : 400, color: filterType === k ? '#0ea5a0' : '#6b7280', background: filterType === k ? '#ccfbf1' : '#f4f6f8', border: '1px solid ' + (filterType === k ? '#5eead4' : '#e5e7eb'), borderRadius: 9999, cursor: 'pointer', fontFamily: 'inherit' }}>
                {label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
              <div style={{ fontSize: 32, marginBottom: 10 }}>📋</div>
              <div style={{ fontSize: 14 }}>Không có giao dịch nào tại {storeName}</div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {filtered.map(log => {
                const conf = typeConfig[log.type]
                const isOpen = expanded === log.id
                return (
                  <div key={log.id} className="card" style={{ overflow: 'hidden' }}>
                    <div
                      onClick={() => setExpanded(isOpen ? null : log.id)}
                      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', cursor: 'pointer', userSelect: 'none' }}
                    >
                      <span style={{ width: 28, height: 28, borderRadius: 7, background: conf.bg, color: conf.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 }}>{conf.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontWeight: 600, fontSize: 14, color: '#0f1117' }}>{conf.label}</span>
                          <span className={`badge ${log.confirmed ? 'badge-green' : 'badge-yellow'}`}>{log.confirmed ? 'Đã xác nhận' : 'Chờ xác nhận'}</span>
                        </div>
                        <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                          <span className="mono">{log.date}</span> · {log.shift} · <strong style={{ color: '#6b7280' }}>{log.employee}</strong> · {log.items.length} mặt hàng
                        </div>
                      </div>
                      <span style={{ color: '#9ca3af', fontSize: 16 }}>{isOpen ? '▲' : '▼'}</span>
                    </div>
                    {isOpen && (
                      <div style={{ borderTop: '1px solid #f3f4f6', background: '#fafafa' }}>
                        <table>
                          <thead>
                            <tr>
                              <th>Nguyên liệu / Sản phẩm</th>
                              <th>Số lượng</th>
                              <th>ĐVT</th>
                              <th>Ghi chú</th>
                            </tr>
                          </thead>
                          <tbody>
                            {log.items.map((item, i) => (
                              <tr key={i}>
                                <td style={{ fontWeight: 500 }}>{item.name}</td>
                                <td className="mono" style={{ fontWeight: 600, color: conf.color }}>{item.qty}</td>
                                <td style={{ color: '#9ca3af', fontSize: 12 }}>{item.unit}</td>
                                <td style={{ fontSize: 12, color: '#6b7280' }}>{item.note || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </>
      )}

      {/* NEW TRANSFER TAB */}
      {activeTab === 'newTransfer' && (
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Ghi nhận nhập / trả nguyên liệu</div>
          <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 18 }}>Cửa hàng: <strong style={{ color: '#0ea5a0' }}>{storeName}</strong></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Ngày</label>
              <input type="date" defaultValue="2025-08-11" style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Ca / Thời điểm</label>
              <select style={{ width: '100%' }}>
                <option>Đầu ca sáng</option>
                <option>Đầu ca chiều</option>
                <option>Cuối ca sáng</option>
                <option>Cuối ca chiều</option>
                <option>Cuối ngày</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Nhân viên</label>
              <select style={{ width: '100%' }}>
                <option>Nguyễn Thị Lan</option>
                <option>Trần Văn Minh</option>
                <option>Lê Thị Hoa</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Loại giao dịch</label>
              <select style={{ width: '100%' }}>
                <option value="transferIn">Nhập vào kho quán</option>
                <option value="transferOut">Trả về kho tổng</option>
              </select>
            </div>
          </div>

          <table style={{ marginBottom: 12 }}>
            <thead>
              <tr>
                <th>Nguyên liệu</th>
                <th>Số lượng</th>
                <th>ĐVT</th>
                <th>Ghi chú</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {newRows.map((row, i) => (
                <tr key={i}>
                  <td>
                    <select value={row.name} onChange={e => setNewRows(r => r.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x))} style={{ width: '100%' }}>
                      <option value="">-- Chọn --</option>
                      {ingredients.map(ing => <option key={ing.id}>{ing.name}</option>)}
                    </select>
                  </td>
                  <td>
                    <input type="number" value={row.qty} onChange={e => setNewRows(r => r.map((x, idx) => idx === i ? { ...x, qty: e.target.value } : x))} style={{ width: 90 }} placeholder="0" />
                  </td>
                  <td>
                    <input type="text" value={row.unit} onChange={e => setNewRows(r => r.map((x, idx) => idx === i ? { ...x, unit: e.target.value } : x))} style={{ width: 70 }} placeholder="kg" />
                  </td>
                  <td>
                    <input type="text" value={row.note} onChange={e => setNewRows(r => r.map((x, idx) => idx === i ? { ...x, note: e.target.value } : x))} style={{ width: '100%' }} placeholder="Ghi chú..." />
                  </td>
                  <td>
                    {newRows.length > 1 && <button onClick={() => setNewRows(r => r.filter((_, idx) => idx !== i))} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: '0 4px' }}>×</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn btn-secondary" onClick={() => addRow(setNewRows)}>+ Thêm dòng</button>
            <button className="btn btn-primary">Ghi nhận & Cập nhật kho</button>
          </div>
        </div>
      )}

      {/* DISPOSE TAB */}
      {activeTab === 'newDispose' && (
        <div className="card" style={{ padding: 24 }}>
          <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 4 }}>Báo cáo hủy hàng / hết hạn</div>
          <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 18 }}>
            Cửa hàng: <strong style={{ color: '#0ea5a0' }}>{storeName}</strong> — bao gồm đồ pha chế dư cuối ca, nguyên liệu hỏng, hết hạn.
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14, marginBottom: 20 }}>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Ngày</label>
              <input type="date" defaultValue="2025-08-11" style={{ width: '100%' }} />
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Nhân viên báo cáo</label>
              <select style={{ width: '100%' }}>
                <option>Nguyễn Thị Lan</option>
                <option>Trần Văn Minh</option>
                <option>Lê Thị Hoa</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: 12, color: '#6b7280', display: 'block', marginBottom: 4 }}>Loại hủy</label>
              <select style={{ width: '100%' }}>
                <option value="expired">Hết hạn / Pha dư</option>
                <option value="disposed">Hỏng / Vỡ / Dập</option>
              </select>
            </div>
          </div>

          <table style={{ marginBottom: 12 }}>
            <thead>
              <tr>
                <th>Mặt hàng</th>
                <th>Số lượng</th>
                <th>ĐVT</th>
                <th>Lý do hủy</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {disposeRows.map((row, i) => (
                <tr key={i}>
                  <td>
                    <input type="text" value={row.name} onChange={e => setDisposeRows(r => r.map((x, idx) => idx === i ? { ...x, name: e.target.value } : x))} style={{ width: '100%' }} placeholder="VD: Nước cam tươi (đã pha)" />
                  </td>
                  <td>
                    <input type="number" value={row.qty} onChange={e => setDisposeRows(r => r.map((x, idx) => idx === i ? { ...x, qty: e.target.value } : x))} style={{ width: 80 }} placeholder="0" />
                  </td>
                  <td>
                    <input type="text" value={row.unit} onChange={e => setDisposeRows(r => r.map((x, idx) => idx === i ? { ...x, unit: e.target.value } : x))} style={{ width: 70 }} placeholder="ly" />
                  </td>
                  <td>
                    <select value={row.reason} onChange={e => setDisposeRows(r => r.map((x, idx) => idx === i ? { ...x, reason: e.target.value } : x))} style={{ width: '100%' }}>
                      <option value="">-- Chọn lý do --</option>
                      <option>Pha dư cuối ca</option>
                      <option>Quá thời hạn sử dụng (2h)</option>
                      <option>Nguyên liệu hỏng / dập</option>
                      <option>Lỗi pha chế</option>
                      <option>Khác</option>
                    </select>
                  </td>
                  <td>
                    {disposeRows.length > 1 && <button onClick={() => setDisposeRows(r => r.filter((_, idx) => idx !== i))} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: '0 4px' }}>×</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button className="btn btn-secondary" onClick={() => setDisposeRows(r => [...r, { name: '', qty: '', unit: '', reason: '' }])}>+ Thêm dòng</button>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
              <button className="btn btn-secondary">Lưu nháp</button>
              <button className="btn btn-danger">Xác nhận hủy hàng</button>
            </div>
          </div>

          <div style={{ marginTop: 20, padding: '12px 16px', background: '#fef3c7', borderRadius: 8, fontSize: 13, color: '#92400e', display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
            <span>⚠</span>
            <span>Hủy hàng sẽ được ghi vào báo cáo hao hụt của <strong>{storeName}</strong> và trừ khỏi tồn kho quán. Chủ quán sẽ nhận thông báo ngay.</span>
          </div>
        </div>
      )}
    </div>
  )
}
