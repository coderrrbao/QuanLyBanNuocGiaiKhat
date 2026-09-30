import { customers } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export default function Customers() {
  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 980 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Khách hàng</h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>Danh sách khách hàng và lịch sử mua hàng</p>
        </div>
        <input type="search" placeholder="Tìm theo tên, SĐT..." style={{ width: 220 }} />
      </div>

      <div className="card-scroll">
        <table style={{ minWidth: 600 }}>
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Số điện thoại</th>
              <th>Số đơn</th>
              <th>Tổng chi tiêu</th>
              <th>TB/đơn</th>
              <th>Lần cuối ghé</th>
              <th>Phân loại</th>
            </tr>
          </thead>
          <tbody>
            {customers.map(c => (
              <tr key={c.id}>
                <td style={{ fontWeight: 500, color: '#0f1117' }}>{c.name}</td>
                <td className="mono" style={{ fontSize: 12 }}>{c.phone}</td>
                <td className="mono">{c.orders}</td>
                <td className="mono" style={{ fontWeight: 600 }}>{fmt(c.totalSpent)}</td>
                <td className="mono" style={{ color: '#6b7280' }}>{fmt(Math.round(c.totalSpent / c.orders))}</td>
                <td className="mono" style={{ fontSize: 12, color: '#6b7280' }}>{c.lastVisit}</td>
                <td>
                  <span className={`badge ${c.type === 'VIP' ? 'badge-teal' : c.type === 'New' ? 'badge-blue' : 'badge-gray'}`}>
                    {c.type}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
