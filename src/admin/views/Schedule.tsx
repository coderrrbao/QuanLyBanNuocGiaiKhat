'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import * as XLSX from 'xlsx'
import { branch, employee, workSchedule } from '../lib/api'
import type { EmployeeRecord } from '../lib/api/employee'
import type { ShiftScheduleRecord, ShiftScheduleStatus } from '../lib/api'

type Props = {
  storeId?: number
}

type BranchOption = Awaited<ReturnType<typeof branch.findAll>>['data'][number]

type ScheduleDraft = {
  employeeId: string
  workDate: string
  shiftName: string
  assignedRole: string
  startTime: string
  endTime: string
  note: string
}

type WeekDay = {
  date: string
  label: string
  shortDate: string
  isWeekend: boolean
}

const statusLabels: Record<ShiftScheduleStatus, string> = {
  assigned: 'Đã xếp',
  completed: 'Hoàn thành',
  absent: 'Vắng',
  cancelled: 'Đã hủy',
}

const statusColors: Record<ShiftScheduleStatus, { color: string; background: string }> = {
  assigned: { color: '#0369a1', background: '#e0f2fe' },
  completed: { color: '#047857', background: '#d1fae5' },
  absent: { color: '#b91c1c', background: '#fee2e2' },
  cancelled: { color: '#64748b', background: '#f1f5f9' },
}

const inputStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '9px 10px',
  border: '1px solid #cbd5e1',
  borderRadius: 7,
  background: '#fff',
  color: '#0f172a',
  fontSize: 13,
}

function localDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getWeekDays(offset: number): WeekDay[] {
  const today = new Date()
  const weekday = today.getDay() || 7
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - weekday + 1 + offset * 7)
  const labels = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật']

  return labels.map((label, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    return {
      date: localDate(date),
      label,
      shortDate: `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`,
      isWeekend: index > 4,
    }
  })
}

function formatTime(value: string) {
  return value.slice(0, 5)
}

function formatHours(start: string, end: string) {
  const [startHour, startMinute] = start.split(':').map(Number)
  const [endHour, endMinute] = end.split(':').map(Number)
  let minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute)
  if (minutes <= 0) minutes += 24 * 60
  return Math.round((minutes / 60) * 10) / 10
}

function makeDraft(workDate: string, record?: ShiftScheduleRecord): ScheduleDraft {
  return {
    employeeId: record ? String(record.employeeId) : '',
    workDate: record?.workDate.slice(0, 10) ?? workDate,
    shiftName: record?.shiftName ?? 'Ca sáng',
    assignedRole: record?.assignedRole ?? 'Nhân viên',
    startTime: record ? formatTime(record.startTime) : '07:00',
    endTime: record ? formatTime(record.endTime) : '15:00',
    note: record?.note ?? '',
  }
}

export default function Schedule({ storeId }: Props) {
  const [branches, setBranches] = useState<BranchOption[]>([])
  const [branchId, setBranchId] = useState('')
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [schedules, setSchedules] = useState<ShiftScheduleRecord[]>([])
  const [weekOffset, setWeekOffset] = useState(0)
  const [refreshKey, setRefreshKey] = useState(0)
  const [loadingBranches, setLoadingBranches] = useState(true)
  const [loadingSchedules, setLoadingSchedules] = useState(false)
  const [error, setError] = useState('')
  const [branchError, setBranchError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<ShiftScheduleRecord | null>(null)
  const [draft, setDraft] = useState<ScheduleDraft | null>(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [busyScheduleId, setBusyScheduleId] = useState<number | null>(null)

  const days = useMemo(() => getWeekDays(weekOffset), [weekOffset])
  const weekStart = days[0]?.date ?? ''
  const weekEnd = days[6]?.date ?? ''
  const selectedBranch = branches.find(item => String(item.id) === branchId)
  const branchEmployees = employees.filter(item => item.branchId === Number(branchId))
  const activeSchedules = schedules.filter(item => item.scheduleStatus !== 'cancelled')
  const assignedHours = activeSchedules.reduce(
    (total, item) => total + formatHours(item.startTime, item.endTime),
    0,
  )

  useEffect(() => {
    let active = true
    setLoadingBranches(true)
    setBranchError('')

    branch.findAll({ type: 'retail', status: 'active', page: 1, limit: 100 })
      .then(result => {
        if (!active) return
        setBranches(result.data)
        const preferred = result.data.find(item => item.id === storeId)
        setBranchId(current => {
          const currentBranch = result.data.find(item => String(item.id) === current)
          return String(currentBranch?.id ?? preferred?.id ?? result.data[0]?.id ?? '')
        })
      })
      .catch(cause => {
        if (active) setBranchError(cause instanceof Error ? cause.message : 'Không tải được danh sách chi nhánh.')
      })
      .finally(() => {
        if (active) setLoadingBranches(false)
      })

    return () => {
      active = false
    }
  }, [storeId])

  useEffect(() => {
    if (!branchId || !weekStart || !weekEnd) {
      setSchedules([])
      setEmployees([])
      return
    }

    let active = true
    setLoadingSchedules(true)
    setError('')

    Promise.all([
      workSchedule.findAll({ branchId: Number(branchId), fromDate: weekStart, toDate: weekEnd }),
      employee.findAll(),
    ])
      .then(([scheduleRows, employeeRows]) => {
        if (!active) return
        setSchedules(scheduleRows)
        setEmployees(employeeRows)
      })
      .catch(cause => {
        if (active) setError(cause instanceof Error ? cause.message : 'Không tải được lịch làm việc.')
      })
      .finally(() => {
        if (active) setLoadingSchedules(false)
      })

    return () => {
      active = false
    }
  }, [branchId, weekStart, weekEnd, refreshKey])

  const reload = useCallback(() => setRefreshKey(value => value + 1), [])

  const openCreate = (workDate: string) => {
    setFormError('')
    setEditing(null)
    setDraft(makeDraft(workDate))
    setModalOpen(true)
  }

  const openEdit = (record: ShiftScheduleRecord) => {
    setFormError('')
    setEditing(record)
    setDraft(makeDraft(record.workDate.slice(0, 10), record))
    setModalOpen(true)
  }

  const closeModal = () => {
    if (saving) return
    setModalOpen(false)
    setFormError('')
    setDraft(null)
    setEditing(null)
  }

  const saveSchedule = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draft || !branchId) return
    if (!draft.employeeId) {
      setFormError('Chọn nhân viên trước khi lưu lịch.')
      return
    }
    if (draft.startTime === draft.endTime) {
      setFormError('Giờ bắt đầu và kết thúc không được trùng nhau.')
      return
    }

    setSaving(true)
    setFormError('')
    const payload = {
      branchId: Number(branchId),
      employeeId: Number(draft.employeeId),
      workDate: draft.workDate,
      shiftName: draft.shiftName.trim(),
      assignedRole: draft.assignedRole.trim(),
      startTime: draft.startTime,
      endTime: draft.endTime,
      note: draft.note.trim() || null,
    }

    try {
      if (editing) {
        await workSchedule.update(editing.scheduleId, payload)
      } else {
        await workSchedule.create(payload)
      }
      setModalOpen(false)
      setDraft(null)
      setEditing(null)
      reload()
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Không lưu được lịch làm việc.')
    } finally {
      setSaving(false)
    }
  }

  const updateStatus = async (record: ShiftScheduleRecord, scheduleStatus: ShiftScheduleStatus) => {
    setBusyScheduleId(record.scheduleId)
    setError('')
    try {
      await workSchedule.update(record.scheduleId, { scheduleStatus })
      reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không cập nhật được trạng thái ca.')
    } finally {
      setBusyScheduleId(null)
    }
  }

  const deleteSchedule = async (record: ShiftScheduleRecord) => {
    if (!window.confirm(`Xóa lịch ${record.shiftName} của ${record.employeeName}?`)) return
    setBusyScheduleId(record.scheduleId)
    setError('')
    try {
      await workSchedule.delete(record.scheduleId)
      reload()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không xóa được lịch làm việc.')
    } finally {
      setBusyScheduleId(null)
    }
  }

  const exportSchedule = () => {
    const rows = schedules.map(item => ({
      'Ngày làm': item.workDate.slice(0, 10),
      'Nhân viên': item.employeeName,
      'Mã nhân viên': item.employeeCode,
      'Ca làm': item.shiftName,
      'Vai trò': item.assignedRole,
      'Bắt đầu': formatTime(item.startTime),
      'Kết thúc': formatTime(item.endTime),
      'Số giờ': formatHours(item.startTime, item.endTime),
      'Trạng thái': statusLabels[item.scheduleStatus],
      'Ghi chú': item.note ?? '',
    }))
    const sheet = XLSX.utils.json_to_sheet(rows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, sheet, 'Lịch làm việc')
    XLSX.writeFile(workbook, `lich-lam-viec-${weekStart}.xlsx`)
  }

  return (
    <div style={{ height: '100%', overflow: 'auto', padding: '22px 24px', boxSizing: 'border-box', color: '#0f172a' }}>
      <div style={{ maxWidth: 1500, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap', marginBottom: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 23, fontWeight: 750 }}>Lịch làm việc</h1>
            <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>
              Lịch ca tuần được đồng bộ trực tiếp với hệ thống.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <label htmlFor="schedule-branch" style={{ fontSize: 12, fontWeight: 650, color: '#475569' }}>Chi nhánh</label>
            <select
              id="schedule-branch"
              value={branchId}
              disabled={loadingBranches || branches.length === 0}
              onChange={event => {
                setBranchId(event.target.value)
                setModalOpen(false)
              }}
              style={{ ...inputStyle, width: 220, padding: '8px 10px' }}
            >
              {branches.length === 0 && <option value="">Không có chi nhánh</option>}
              {branches.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <button
              type="button"
              onClick={exportSchedule}
              disabled={schedules.length === 0}
              aria-label="Xuất lịch làm việc sang Excel"
              style={buttonStyle('#fff', '#334155', '#cbd5e1')}
            >
              Xuất lịch sang Excel
            </button>
          </div>
        </div>

        {(branchError || error) && (
          <div role="alert" style={{ marginBottom: 14, padding: '10px 12px', borderRadius: 8, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', fontSize: 13 }}>
            {branchError || error}
          </div>
        )}

        <section style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
          <SummaryCard label="Ca trong tuần" value={String(schedules.length)} />
          <SummaryCard label="Nhân viên được xếp" value={String(new Set(activeSchedules.map(item => item.employeeId)).size)} />
          <SummaryCard label="Tổng giờ ca" value={`${Math.round(assignedHours * 10) / 10} giờ`} />
          <SummaryCard label="Chi nhánh" value={selectedBranch?.name ?? (loadingBranches ? 'Đang tải...' : 'Chưa chọn')} />
        </section>

        <section style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '13px 15px', borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button type="button" aria-label="Tuần trước" onClick={() => setWeekOffset(value => value - 1)} style={buttonStyle('#fff', '#334155', '#cbd5e1')}>‹</button>
              <button type="button" onClick={() => setWeekOffset(0)} style={buttonStyle('#fff', '#334155', '#cbd5e1')}>Tuần này</button>
              <button type="button" aria-label="Tuần sau" onClick={() => setWeekOffset(value => value + 1)} style={buttonStyle('#fff', '#334155', '#cbd5e1')}>›</button>
              <strong style={{ marginLeft: 5, fontSize: 14 }}>{weekStart} — {weekEnd}</strong>
            </div>
            <span style={{ fontSize: 12, color: '#64748b' }}>
              Lịch được lưu ngay khi tạo hoặc cập nhật.
            </span>
          </div>

          {loadingSchedules ? (
            <div role="status" style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 13 }}>Đang tải lịch làm việc...</div>
          ) : !branchId ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#64748b', fontSize: 13 }}>
              {loadingBranches ? 'Đang tải danh sách chi nhánh...' : 'Không tìm thấy chi nhánh bán lẻ đang hoạt động.'}
            </div>
          ) : (
            <div style={{ width: '100%', minWidth: 0 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
                {days.map(day => {
                  const daySchedules = schedules
                    .filter(item => item.workDate.slice(0, 10) === day.date)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime) || a.employeeName.localeCompare(b.employeeName, 'vi'))

                  return (
                    <div key={day.date} style={{ minWidth: 0, minHeight: 420, boxSizing: 'border-box', borderRight: '1px solid #e2e8f0', background: day.isWeekend ? '#fbfdff' : '#fff' }}>
                      <div style={{ position: 'sticky', top: 0, zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5, padding: '11px 9px', borderBottom: '1px solid #e2e8f0', background: day.isWeekend ? '#f8fafc' : '#fff' }}>
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700 }}>{day.label}</div>
                          <div style={{ marginTop: 2, color: '#64748b', fontSize: 11 }}>{day.shortDate}</div>
                        </div>
                        <button
                          type="button"
                          aria-label={`Thêm lịch ngày ${day.shortDate}`}
                          disabled={branchEmployees.length === 0}
                          onClick={() => openCreate(day.date)}
                          style={{ ...buttonStyle('#ecfdf5', '#047857', '#a7f3d0'), padding: '5px 9px', fontSize: 16 }}
                        >
                          +
                        </button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 8 }}>
                        {daySchedules.map(record => {
                          const statusColor = statusColors[record.scheduleStatus]
                          const busy = busyScheduleId === record.scheduleId
                          return (
                            <article key={record.scheduleId} style={{ minWidth: 0, padding: 8, border: '1px solid #e2e8f0', borderLeft: `3px solid ${statusColor.color}`, borderRadius: 8, background: '#fff', opacity: busy ? 0.6 : 1 }}>
                              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 5 }}>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12.5, fontWeight: 700 }}>{record.employeeName}</div>
                                  <div style={{ marginTop: 3, color: '#64748b', fontSize: 11 }}>{record.employeeCode}</div>
                                </div>
                                <button type="button" disabled={busy} aria-label={`Sửa lịch ${record.employeeName}`} onClick={() => openEdit(record)} style={iconButtonStyle}>✎</button>
                              </div>
                              <div style={{ marginTop: 9, overflowWrap: 'anywhere', fontSize: 11.5, fontWeight: 650 }}>{record.shiftName} · {record.assignedRole}</div>
                              <div style={{ marginTop: 4, color: '#475569', fontSize: 11.5 }}>
                                {formatTime(record.startTime)}–{formatTime(record.endTime)} · {formatHours(record.startTime, record.endTime)} giờ
                              </div>
                              {record.note && <div style={{ marginTop: 5, color: '#64748b', fontSize: 11, overflowWrap: 'anywhere' }}>{record.note}</div>}
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 5, marginTop: 9 }}>
                                <select
                                  aria-label={`Trạng thái lịch ${record.employeeName}`}
                                  value={record.scheduleStatus}
                                  disabled={busy}
                                  onChange={event => updateStatus(record, event.target.value as ShiftScheduleStatus)}
                                  style={{ maxWidth: 115, padding: '4px 5px', border: `1px solid ${statusColor.color}30`, borderRadius: 6, color: statusColor.color, background: statusColor.background, fontSize: 10.5, fontWeight: 650 }}
                                >
                                  {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </select>
                                <button type="button" disabled={busy} onClick={() => deleteSchedule(record)} style={{ ...iconButtonStyle, color: '#b91c1c' }}>Xóa</button>
                              </div>
                            </article>
                          )
                        })}
                        {daySchedules.length === 0 && (
                          <div style={{ padding: '17px 5px', textAlign: 'center', color: '#94a3b8', fontSize: 11.5 }}>Chưa xếp ca</div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </section>

        {modalOpen && draft && (
          <div role="presentation" onMouseDown={event => {
            if (event.target === event.currentTarget) closeModal()
          }} style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15, 23, 42, .45)' }}>
            <form onSubmit={saveSchedule} style={{ width: 'min(100%, 520px)', maxHeight: '90vh', overflow: 'auto', padding: 20, borderRadius: 12, background: '#fff', boxShadow: '0 20px 50px rgba(15, 23, 42, .22)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 18 }}>
                <h2 style={{ margin: 0, fontSize: 18 }}>{editing ? 'Cập nhật lịch ca' : 'Xếp ca làm việc'}</h2>
                <button type="button" onClick={closeModal} disabled={saving} style={iconButtonStyle} aria-label="Đóng">✕</button>
              </div>
              {formError && (
                <div role="alert" style={{ marginBottom: 12, padding: '9px 10px', borderRadius: 7, color: '#b91c1c', background: '#fef2f2', border: '1px solid #fecaca', fontSize: 12 }}>
                  {formError}
                </div>
              )}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <FormField label="Nhân viên">
                  <select required value={draft.employeeId} onChange={event => setDraft({ ...draft, employeeId: event.target.value })} style={inputStyle}>
                    <option value="">Chọn nhân viên</option>
                    {branchEmployees.map(item => <option key={item.employeeId} value={item.employeeId}>{item.fullName} · {item.employeeCode}</option>)}
                  </select>
                </FormField>
                <FormField label="Ngày làm">
                  <input required type="date" min={weekStart} max={weekEnd} value={draft.workDate} onChange={event => setDraft({ ...draft, workDate: event.target.value })} style={inputStyle} />
                </FormField>
                <FormField label="Tên ca">
                  <input required maxLength={50} value={draft.shiftName} onChange={event => setDraft({ ...draft, shiftName: event.target.value })} style={inputStyle} />
                </FormField>
                <FormField label="Vai trò trong ca">
                  <input required maxLength={50} value={draft.assignedRole} onChange={event => setDraft({ ...draft, assignedRole: event.target.value })} style={inputStyle} />
                </FormField>
                <FormField label="Bắt đầu">
                  <input required type="time" value={draft.startTime} onChange={event => setDraft({ ...draft, startTime: event.target.value })} style={inputStyle} />
                </FormField>
                <FormField label="Kết thúc">
                  <input required type="time" value={draft.endTime} onChange={event => setDraft({ ...draft, endTime: event.target.value })} style={inputStyle} />
                </FormField>
                <div style={{ gridColumn: '1 / -1' }}>
                  <FormField label="Ghi chú">
                    <textarea maxLength={2000} rows={3} value={draft.note} onChange={event => setDraft({ ...draft, note: event.target.value })} style={{ ...inputStyle, resize: 'vertical' }} />
                  </FormField>
                </div>
              </div>
              {branchEmployees.length === 0 && (
                <p style={{ margin: '12px 0 0', color: '#b91c1c', fontSize: 12 }}>Chi nhánh này chưa có nhân viên được gán.</p>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
                <button type="button" onClick={closeModal} disabled={saving} style={buttonStyle('#fff', '#334155', '#cbd5e1')}>Đóng</button>
                <button type="submit" disabled={saving || branchEmployees.length === 0} style={buttonStyle('#059669', '#fff', '#059669')}>
                  {saving ? 'Đang lưu...' : editing ? 'Lưu thay đổi' : 'Tạo lịch'}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ flex: '1 1 175px', minWidth: 150, padding: '12px 14px', border: '1px solid #e2e8f0', borderRadius: 10, background: '#fff' }}>
      <div style={{ color: '#64748b', fontSize: 11.5, fontWeight: 600 }}>{label}</div>
      <div style={{ marginTop: 5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: '#0f172a', fontSize: 17, fontWeight: 750 }}>{value}</div>
    </div>
  )
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 6, color: '#475569', fontSize: 12, fontWeight: 650 }}>
      {label}
      {children}
    </label>
  )
}

function buttonStyle(background: string, color: string, borderColor: string): CSSProperties {
  return {
    padding: '8px 11px',
    border: `1px solid ${borderColor}`,
    borderRadius: 7,
    background,
    color,
    fontSize: 12,
    fontWeight: 650,
    cursor: 'pointer',
    whiteSpace: 'nowrap',
  }
}

const iconButtonStyle: CSSProperties = {
  padding: '4px 6px',
  border: 'none',
  borderRadius: 5,
  background: 'transparent',
  color: '#475569',
  fontSize: 12,
  fontWeight: 650,
  cursor: 'pointer',
}
