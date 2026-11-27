import { useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { payroll } from '../lib/api'
import type { PayrollRecord } from '../lib/api/payroll'

function fmt(value: number | string | null) {
  if (value === null) return 'Chưa cấu hình'
  return `${Number(value).toLocaleString('vi-VN')}₫`
}

function currentMonth() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export default function Payroll() {
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [records, setRecords] = useState<PayrollRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    payroll.findMonthly(selectedMonth)
      .then(result => {
        if (active) setRecords(result)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu bảng lương.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [selectedMonth])

  const configuredRecords = records.filter(record => record.hourlyWage !== null)
  const totalPayroll = configuredRecords.reduce((sum, record) => sum + Number(record.totalPay ?? 0), 0)
  const unconfiguredCount = records.length - configuredRecords.length

  const exportPayroll = () => {
    const rows = records.map(record => ({
      'Mã nhân viên': record.employeeCode,
      'Nhân viên': record.employeeName,
      'Chi nhánh': record.branchName ?? '',
      'Số ca hoàn thành': record.shiftCount,
      'Giờ làm theo lịch': Number(record.scheduledHours),
      'Lương/giờ': record.hourlyWage === null ? '' : Number(record.hourlyWage),
      'Lương cơ bản': record.totalPay === null ? '' : Number(record.totalPay),
      'Trạng thái lương': record.hourlyWage === null ? 'Chưa cấu hình' : 'Đã tính',
    }))
    const sheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Bảng lương')
    XLSX.writeFile(workbook, `bang-luong-${selectedMonth}.xlsx`)
  }

  const monthLabel = useMemo(() => {
    const [year, month] = selectedMonth.split('-')
    return `Tháng ${Number(month)}/${year}`
  }, [selectedMonth])

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1020 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Bảng lương</h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>
            Giờ làm từ ca đã hoàn thành × lương theo giờ đã cấu hình · {monthLabel}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
          <input type="month" value={selectedMonth} onChange={event => setSelectedMonth(event.target.value)} />
          <button type="button" className="btn btn-secondary" onClick={exportPayroll} disabled={loading || records.length === 0}>
            ↓ Xuất Excel
          </button>
        </div>
      </div>

      {error && <div role="alert" style={{ marginBottom: 12, color: '#b91c1c', background: '#fef2f2', borderRadius: 8, padding: '10px 12px' }}>{error}</div>}
      {unconfiguredCount > 0 && (
        <div role="status" style={{ marginBottom: 12, color: '#92400e', background: '#fffbeb', borderRadius: 8, padding: '10px 12px', fontSize: 13 }}>
          {unconfiguredCount} nhân viên chưa được cấu hình lương theo giờ. Hãy cập nhật hồ sơ nhân viên trước khi tính đủ bảng lương.
        </div>
      )}

      {loading ? (
        <div style={{ padding: 24, color: '#64748b' }}>Đang tải bảng lương...</div>
      ) : (
        <div className="card-scroll">
          <table style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th>Nhân viên</th>
                <th>Ca hoàn thành</th>
                <th>Giờ làm</th>
                <th>Lương/giờ</th>
                <th>Lương cơ bản</th>
              </tr>
            </thead>
            <tbody>
              {records.map(record => (
                <tr key={record.employeeId}>
                  <td style={{ fontWeight: 500 }}>{record.employeeName}</td>
                  <td className="mono">{record.shiftCount}</td>
                  <td className="mono">{Number(record.scheduledHours).toLocaleString('vi-VN')}h</td>
                  <td className="mono" style={{ fontSize: 12, color: '#6b7280' }}>{fmt(record.hourlyWage)}</td>
                  <td className="mono" style={{ fontWeight: 700, color: record.totalPay === null ? '#92400e' : '#0ea5a0' }}>{fmt(record.totalPay)}</td>
                </tr>
              ))}
              {records.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: '#64748b', padding: 24 }}>Không có nhân viên.</td></tr>}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={4} style={{ fontWeight: 700, fontSize: 14, padding: '14px 14px', textAlign: 'right', color: '#374151' }}>Tổng lương đã cấu hình:</td>
                <td className="mono" style={{ fontWeight: 700, fontSize: 16, color: '#0ea5a0', padding: '14px 14px' }}>{fmt(totalPayroll)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </div>
  )
}
