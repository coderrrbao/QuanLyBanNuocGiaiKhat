import { useEffect, useMemo, useState } from 'react'
import { user } from '../lib/api'
import type { AuditLogRecord } from '../lib/api/user'

type LogType = 'danger' | 'warning' | 'info'

const typeLabel: Record<LogType, string> = { danger: 'Nguy hiểm', warning: 'Cảnh báo', info: 'Thông tin' }
const typeClass: Record<LogType, string> = { danger: 'badge-red', warning: 'badge-yellow', info: 'badge-blue' }

export default function Logs() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([])
  const [typeFilter, setTypeFilter] = useState('all')
  const [userFilter, setUserFilter] = useState('all')
  const [selectedDate, setSelectedDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    user.findAuditLogs()
      .then(records => {
        if (active) setLogs(records)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được nhật ký hệ thống.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filtered = logs.filter(log => {
    if (selectedDate && log.createdAt.slice(0, 10) !== selectedDate) return false
    if (typeFilter === 'warning' && log.riskLevel === 'INFO') return false
    if (typeFilter === 'danger' && log.riskLevel !== 'DANGER') return false
    if (userFilter !== 'all' && log.employeeName !== userFilter) return false
    return true
  })
  const uniqueUsers = useMemo(() => Array.from(new Set(logs.map(log => log.employeeName))), [logs])

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1080 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>Log hệ thống</h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>Nhật ký kiểm toán được ghi nhận trong cơ sở dữ liệu</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' as const }}>
          <input type="date" value={selectedDate} onChange={event => setSelectedDate(event.target.value)} />
          <select value={userFilter} onChange={event => setUserFilter(event.target.value)}>
            <option value="all">Tất cả nhân viên</option>
            {uniqueUsers.map(user => <option key={user} value={user}>{user}</option>)}
          </select>
          <select value={typeFilter} onChange={event => setTypeFilter(event.target.value)}>
            <option value="all">Tất cả loại</option>
            <option value="warning">Cảnh báo trở lên</option>
            <option value="danger">Chỉ nguy hiểm</option>
          </select>
        </div>
      </div>

      {error && <div role="alert" style={{ marginBottom: 12, color: '#b91c1c', background: '#fef2f2', borderRadius: 8, padding: '10px 12px' }}>{error}</div>}
      {loading ? <div style={{ padding: 24, color: '#64748b' }}>Đang tải nhật ký...</div> : (
      <>
      <div className="card-scroll log-table-wrap">
        <table style={{ minWidth: 620 }}>
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Nhân viên</th>
              <th>Hành động</th>
              <th>Chi tiết</th>
              <th>Mức độ</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(log => (
              <tr key={log.logId}>
                <td className="mono" style={{ fontSize: 12 }}>{new Date(log.createdAt).toLocaleString('vi-VN')}</td>
                <td style={{ fontWeight: 500 }}>{log.employeeName}</td>
                <td style={{ fontSize: 13.5, color: '#0f1117' }}>{log.actionType}</td>
                <td style={{ fontSize: 12.5, color: '#6b7280' }}>
                  {log.description}{log.recordId ? ` · ${log.entityName ?? 'Bản ghi'} ${log.recordId}` : ''}
                </td>
                <td><span className={`badge ${typeClass[log.riskLevel === 'DANGER' ? 'danger' : log.riskLevel === 'WARNING' ? 'warning' : 'info']}`}>{typeLabel[log.riskLevel === 'DANGER' ? 'danger' : log.riskLevel === 'WARNING' ? 'warning' : 'info']}</span></td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={5} style={{ padding: 20, textAlign: 'center', color: '#64748b' }}>Không có nhật ký phù hợp.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="log-card-wrap" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.map(log => (
          <div key={log.logId} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '12px 14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <strong style={{ fontSize: 13.5, color: '#0f1117' }}>{log.actionType}</strong>
              <span className={`badge ${typeClass[log.riskLevel === 'DANGER' ? 'danger' : log.riskLevel === 'WARNING' ? 'warning' : 'info']}`} style={{ fontSize: 11 }}>{typeLabel[log.riskLevel === 'DANGER' ? 'danger' : log.riskLevel === 'WARNING' ? 'warning' : 'info']}</span>
            </div>
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
              {new Date(log.createdAt).toLocaleString('vi-VN')} · {log.employeeName} · {log.description}
            </div>
          </div>
        ))}
      </div>
      </>
      )}
    </div>
  )
}
