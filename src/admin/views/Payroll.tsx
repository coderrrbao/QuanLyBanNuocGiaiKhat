import { employees, shifts } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export default function Payroll() {
  const empPayroll = employees.map(e => {
    const empShifts = shifts.filter(s => s.employee === e.name)
    const hours = empShifts.length * 8
    const base = hours * e.wage
    const deduction = e.name === 'Trần Văn Minh' ? 50000 : 0
    const net = base - deduction
    return { ...e, hours, base, deduction, net, empShifts: empShifts.length }
  })

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1020 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Chấm lương</h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>Tính lương, trừ lương, xuất bảng lương tháng 8/2025</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
          <select>
            <option>Tháng 8/2025</option>
            <option>Tháng 7/2025</option>
          </select>
          <button className="btn btn-secondary">↓ Xuất Excel</button>
          <button className="btn btn-primary">Xác nhận trả lương</button>
        </div>
      </div>

      <div className="card-scroll">
        <table style={{ minWidth: 600 }}>
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th>Ca làm</th>
              <th>Giờ làm</th>
              <th>Lương/giờ</th>
              <th>Lương cơ bản</th>
              <th>Trừ lương</th>
              <th>Thực nhận</th>
              <th>Lý do trừ</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {empPayroll.filter(e => e.status === 'active').map(e => (
              <tr key={e.id}>
                <td style={{ fontWeight: 500 }}>{e.name}</td>
                <td className="mono">{e.empShifts}</td>
                <td className="mono">{e.hours}h</td>
                <td className="mono" style={{ fontSize: 12, color: '#6b7280' }}>{fmt(e.wage)}</td>
                <td className="mono">{fmt(e.base)}</td>
                <td className="mono" style={{ color: e.deduction > 0 ? '#ef4444' : '#9ca3af' }}>
                  {e.deduction > 0 ? '- ' + fmt(e.deduction) : '—'}
                </td>
                <td className="mono" style={{ fontWeight: 700, fontSize: 15, color: '#0ea5a0' }}>{fmt(e.net)}</td>
                <td style={{ fontSize: 12, color: '#9ca3af' }}>
                  {e.deduction > 0 ? 'Vi phạm nội quy' : '—'}
                </td>
                <td>
                  <button className="btn btn-secondary" style={{ fontSize: 11, padding: '4px 8px' }}>Trừ lương</button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={6} style={{ fontWeight: 700, fontSize: 14, padding: '14px 14px', textAlign: 'right', color: '#374151' }}>Tổng chi lương:</td>
              <td className="mono" style={{ fontWeight: 700, fontSize: 16, color: '#0ea5a0', padding: '14px 14px' }}>
                {fmt(empPayroll.filter(e => e.status === 'active').reduce((s, e) => s + e.net, 0))}
              </td>
              <td colSpan={2}></td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Attendance summary */}
      <div style={{ marginTop: 24 }}>
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>Chi tiết ngày công</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          {empPayroll.filter(e => e.status === 'active').map(e => (
            <div key={e.id} className="stat-card">
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{e.name}</div>
              <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>
                <span className="mono">{e.empShifts}</span> ca × <span className="mono">8h</span> = <span className="mono">{e.hours}h</span>
              </div>
              <div style={{ fontSize: 13, color: '#6b7280' }}>
                <span className="mono">{e.hours}h</span> × <span className="mono">{fmt(e.wage)}</span> = <span className="mono" style={{ color: '#0ea5a0', fontWeight: 600 }}>{fmt(e.base)}</span>
              </div>
              {e.deduction > 0 && (
                <div style={{ marginTop: 6, fontSize: 12, color: '#ef4444' }}>Trừ: {fmt(e.deduction)} (vi phạm)</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
