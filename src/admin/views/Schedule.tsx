import { useState, useEffect } from 'react'
import { employees } from '../data/mockData'

type Role = 'cashier' | 'bartender' | 'server'

export type ShiftTemplate = {
  id: string
  name: string
  startTime: string
  endTime: string
  color: string
  bg: string
  border: string
}

export type ShiftAssignment = {
  shiftId: string
  role: Role
}

const defaultShifts: ShiftTemplate[] = [
  { id: 'shiftMorning',   name: 'Ca Sáng',  startTime: '07:00', endTime: '15:00', color: '#0f766e', bg: '#ccfbf1', border: '#5eead4' },
  { id: 'shiftAfternoon', name: 'Ca Chiều', startTime: '15:00', endTime: '23:00', color: '#4338ca', bg: '#e0e7ff', border: '#a5b4fc' },
]

const DAYS = [
  { key: 'mon', label: 'Thứ 2', date: '11/08' },
  { key: 'tue', label: 'Thứ 3', date: '12/08' },
  { key: 'wed', label: 'Thứ 4', date: '13/08' },
  { key: 'thu', label: 'Thứ 5', date: '14/08' },
  { key: 'fri', label: 'Thứ 6', date: '15/08' },
  { key: 'sat', label: 'Thứ 7', date: '16/08' },
  { key: 'sun', label: 'Chủ Nhật', date: '17/08' },
]

const roleInfo: Record<Role, { label: string; color: string; bg: string }> = {
  cashier:   { label: 'Thu ngân', color: '#0284c7', bg: '#e0f2fe' },
  bartender: { label: 'Pha chế',  color: '#d97706', bg: '#fef3c7' },
  server:    { label: 'Phục vụ',  color: '#7c3aed', bg: '#ede9fe' },
}

function calculateShiftHours(start: string, end: string): number {
  const [sH, sM] = start.split(':').map(Number)
  const [eH, eM] = end.split(':').map(Number)
  let diffMin = (eH * 60 + eM) - (sH * 60 + sM)
  if (diffMin <= 0) diffMin += 24 * 60
  return Math.round((diffMin / 60) * 10) / 10
}

interface Props {
  storeId?: number
  storeName: string
  storeStaff?: string[]
}

export default function Schedule({ storeId = 2, storeName, storeStaff = [] }: Props) {
  const activeEmployees = employees.filter(e => e.status === 'active')
  const availableStaff = storeStaff.length > 0
    ? activeEmployees.filter(e => storeStaff.includes(e.name))
    : activeEmployees

  const shiftStorageKey = `pos_shifts_config_store_${storeId}`
  const [shiftList, setShiftList] = useState<ShiftTemplate[]>(() => {
    const saved = localStorage.getItem(shiftStorageKey)
    if (saved) {
      try { return JSON.parse(saved) } catch (e) { /* fallback */ }
    }
    return defaultShifts
  })

  const rosterStorageKey = `pos_roster_data_store_${storeId}`
  const [roster, setRoster] = useState<Record<string, Record<string, ShiftAssignment[]>>>(() => {
    const saved = localStorage.getItem(rosterStorageKey)
    if (saved) {
      try { return JSON.parse(saved) } catch (e) { /* fallback */ }
    }
    const initial: Record<string, Record<string, ShiftAssignment[]>> = {}
    availableStaff.forEach(emp => {
      initial[emp.name] = Object.fromEntries(DAYS.map(d => [d.key, []]))
    })
    return initial
  })

  useEffect(() => {
    localStorage.setItem(shiftStorageKey, JSON.stringify(shiftList))
  }, [shiftList, shiftStorageKey])

  useEffect(() => {
    localStorage.setItem(rosterStorageKey, JSON.stringify(roster))
  }, [roster, rosterStorageKey])

  const [weekOffset, setWeekOffset] = useState(0)
  const [showConfigModal, setShowConfigModal] = useState(false)
  const [rolePicker, setRolePicker] = useState<{ empName: string; dayKey: string; shiftId: string } | null>(null)

  const toggleShift = (empName: string, dayKey: string, shiftId: string, defaultRole: Role) => {
    setRoster(prev => {
      const dayShifts = prev[empName]?.[dayKey] || []
      const exists = dayShifts.find(s => s.shiftId === shiftId)

      let updated: ShiftAssignment[]
      if (exists) {
        updated = dayShifts.filter(s => s.shiftId !== shiftId)
      } else {
        updated = [...dayShifts, { shiftId, role: defaultRole }]
      }

      return {
        ...prev,
        [empName]: {
          ...prev[empName],
          [dayKey]: updated,
        },
      }
    })
  }

  const updateRole = (empName: string, dayKey: string, shiftId: string, newRole: Role) => {
    setRoster(prev => {
      const dayShifts = prev[empName]?.[dayKey] || []
      const updated = dayShifts.map(s => s.shiftId === shiftId ? { ...s, role: newRole } : s)
      return {
        ...prev,
        [empName]: {
          ...prev[empName],
          [dayKey]: updated,
        },
      }
    })
    setRolePicker(null)
  }

  const getEmpTotalHours = (empName: string) => {
    const days = roster[empName] || {}
    let totalH = 0
    Object.values(days).forEach(assignments => {
      assignments.forEach(asg => {
        const shiftObj = shiftList.find(s => s.id === asg.shiftId)
        if (shiftObj) {
          totalH += calculateShiftHours(shiftObj.startTime, shiftObj.endTime)
        }
      })
    })
    return Math.round(totalH * 10) / 10
  }

  const getEmpEstimatedWage = (empName: string) => {
    const emp = availableStaff.find(e => e.name === empName)
    const hours = getEmpTotalHours(empName)
    return hours * (emp?.wage ?? 25000)
  }

  const totalShiftsInWeek = Object.keys(roster).reduce((sum, name) => {
    const days = roster[name] || {}
    return sum + Object.values(days).reduce((acc, shifts) => acc + shifts.length, 0)
  }, 0)

  const totalPayrollEstimate = Object.keys(roster).reduce((sum, name) => sum + getEmpEstimatedWage(name), 0)

  return (
    <div style={{ padding: '24px 32px', color: '#111827', maxWidth: 1380 }}>
      
      {/* 1. Header & Điều hướng tuần */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 20 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 24 }}>📅</span>
            <h1 style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>Quản Lý & Xếp Lịch Làm Việc Tuần</h1>
            <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '3px 10px', borderRadius: 9999, fontSize: 12, fontWeight: 600 }}>
              🏬 {storeName}
            </span>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
            Hỗ trợ 1 nhân sự làm nhiều ca trong ngày. Khung giờ được lưu tự động theo từng cơ sở.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => setShowConfigModal(true)}
            style={{
              background: '#fff',
              color: '#374151',
              border: '1.5px solid #d1d5db',
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}
          >
            <span>⏰</span> Cài đặt khung ca ({shiftList.length} ca)
          </button>

          <div style={{ display: 'inline-flex', background: '#fff', border: '1px solid #d1d5db', borderRadius: 8, padding: 2 }}>
            <button
              onClick={() => setWeekOffset(w => w - 1)}
              style={{ border: 'none', background: 'transparent', padding: '6px 12px', fontSize: 12.5, cursor: 'pointer', borderRadius: 6 }}
            >
              ◀ Tuần trước
            </button>
            <button
              onClick={() => setWeekOffset(0)}
              style={{ border: 'none', background: weekOffset === 0 ? '#f3f4f6' : 'transparent', padding: '6px 14px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', borderRadius: 6 }}
            >
              Tuần này
            </button>
            <button
              onClick={() => setWeekOffset(w => w + 1)}
              style={{ border: 'none', background: 'transparent', padding: '6px 12px', fontSize: 12.5, cursor: 'pointer', borderRadius: 6 }}
            >
              Tuần sau ▶
            </button>
          </div>

          <button
            onClick={() => alert('Đã lưu dữ liệu phân ca thành công vào bộ nhớ hệ thống!')}
            style={{
              background: 'linear-gradient(135deg, #00a884 0%, #059669 100%)',
              color: '#fff',
              border: 'none',
              padding: '8px 18px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              boxShadow: '0 2px 6px rgba(0, 168, 132, 0.25)',
            }}
          >
            ✓ Lưu lịch tuần
          </button>
        </div>
      </div>

      {/* 2. Hàng chỉ số tóm tắt */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Khung ca áp dụng</div>
          <div style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: '4px 0 2px' }}>
            {shiftList.map(s => `${s.name} (${s.startTime}–${s.endTime})`).join(' · ')}
          </div>
          <div style={{ fontSize: 11.5, color: '#00a884' }}>Tự động tính lương theo số giờ thực tế</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Tổng lượt ca / Tuần</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#0284c7', margin: '3px 0 1px' }}>
            {totalShiftsInWeek} lượt ca
          </div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Phân bổ cho {availableStaff.length} nhân sự</div>
        </div>

        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#047857', textTransform: 'uppercase' }}>Dự toán quỹ lương tuần</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#059669', margin: '3px 0 1px' }}>
            {totalPayrollEstimate.toLocaleString('vi-VN')}₫
          </div>
          <div style={{ fontSize: 11.5, color: '#065f46' }}>Tính theo giờ công thực tế từng ca</div>
        </div>
      </div>

      {/* 3. Bảng Ma trận Nhân viên x Các ngày trong tuần */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden', boxShadow: '0 1px 3px rgba(0,0,0,0.03)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 1040 }}>
            <thead>
              <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', width: 210, fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                  NHÂN VIÊN
                </th>
                {DAYS.map(day => (
                  <th key={day.key} style={{ padding: '12px 6px', textAlign: 'center', minWidth: 130, fontSize: 11, fontWeight: 700, color: '#374151', textTransform: 'uppercase' }}>
                    <div>{day.label}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace', fontWeight: 500 }}>{day.date}</div>
                  </th>
                ))}
                <th style={{ padding: '12px 16px', textAlign: 'right', width: 140, fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>
                  TỔNG GIỜ / LƯƠNG
                </th>
              </tr>
            </thead>

            <tbody>
              {availableStaff.map(emp => {
                const totalHours = getEmpTotalHours(emp.name)
                const totalWage = getEmpEstimatedWage(emp.name)
                const defaultRole: Role = emp.role === 'Pha chế' ? 'bartender' : emp.role === 'Thu ngân' ? 'cashier' : 'server'

                return (
                  <tr key={emp.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 16px', background: '#fafbfc' }}>
                      <div style={{ fontWeight: 700, color: '#111827', fontSize: 13.5 }}>{emp.name}</div>
                      <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                        {emp.role} · <span style={{ fontFamily: 'monospace' }}>{emp.wage.toLocaleString('vi-VN')}₫/h</span>
                      </div>
                    </td>

                    {DAYS.map(day => {
                      const dayAssignments = roster[emp.name]?.[day.key] || []
                      const isOvertime = dayAssignments.length >= 2

                      return (
                        <td
                          key={day.key}
                          style={{
                            padding: '6px 4px',
                            textAlign: 'center',
                            verticalAlign: 'top',
                            background: isOvertime ? '#fffdf5' : 'transparent',
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minHeight: 64 }}>
                            {shiftList.map(shift => {
                              const active = dayAssignments.find(s => s.shiftId === shift.id)
                              const rInfo = active ? roleInfo[active.role] : null
                              const isPicking = rolePicker?.empName === emp.name && rolePicker?.dayKey === day.key && rolePicker?.shiftId === shift.id

                              return (
                                <div key={shift.id} style={{ position: 'relative' }}>
                                  <div
                                    onClick={() => toggleShift(emp.name, day.key, shift.id, defaultRole)}
                                    style={{
                                      padding: '4px 6px',
                                      borderRadius: 5,
                                      fontSize: 11,
                                      fontWeight: active ? 700 : 500,
                                      cursor: 'pointer',
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      transition: 'all 0.12s ease',
                                      background: active ? shift.bg : '#f9fafb',
                                      color: active ? shift.color : '#9ca3af',
                                      border: `1px solid ${active ? shift.border : '#e5e7eb'}`,
                                    }}
                                  >
                                    <span>{active ? `✓ ${shift.name}` : `+ ${shift.name}`}</span>

                                    {active && rInfo && (
                                      <span
                                        onClick={(e) => {
                                          e.stopPropagation()
                                          setRolePicker(isPicking ? null : { empName: emp.name, dayKey: day.key, shiftId: shift.id })
                                        }}
                                        style={{
                                          fontSize: 9.5,
                                          fontWeight: 700,
                                          padding: '1px 5px',
                                          borderRadius: 4,
                                          background: rInfo.bg,
                                          color: rInfo.color,
                                          border: `1px solid ${rInfo.color}33`,
                                        }}
                                        title="Bấm để đổi vai trò trực"
                                      >
                                        {rInfo.label} ▾
                                      </span>
                                    )}
                                  </div>

                                  {/* Menu popup đổi vai trò - đã fix lỗi undefined active */}
                                  {isPicking && active && (
                                    <div style={{
                                      position: 'absolute', top: 'calc(100% + 2px)', left: 0, right: 0, zIndex: 60,
                                      background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6,
                                      boxShadow: '0 8px 20px rgba(0,0,0,0.15)', padding: 4, display: 'flex', flexDirection: 'column', gap: 3
                                    }}>
                                      {(Object.keys(roleInfo) as Role[]).map(r => (
                                        <button
                                          key={r}
                                          onClick={() => updateRole(emp.name, day.key, shift.id, r)}
                                          style={{
                                            border: 'none', background: active.role === r ? roleInfo[r].bg : 'transparent',
                                            color: roleInfo[r].color, padding: '3px 6px', fontSize: 11, fontWeight: 600,
                                            borderRadius: 4, textAlign: 'left', cursor: 'pointer'
                                          }}
                                        >
                                          {roleInfo[r].label}
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )
                            })}

                            {isOvertime && (
                              <div style={{ fontSize: 9.5, fontWeight: 700, color: '#d97706' }}>
                                ⚡ Tăng ca ({dayAssignments.length} ca)
                              </div>
                            )}
                          </div>
                        </td>
                      )
                    })}

                    <td style={{ padding: '12px 16px', textAlign: 'right', background: '#fafbfc' }}>
                      <div style={{ fontWeight: 800, fontSize: 13.5, color: '#111827' }}>
                        {totalHours} giờ
                      </div>
                      <div style={{ fontSize: 11, color: '#059669', fontWeight: 600, marginTop: 2, fontFamily: 'monospace' }}>
                        {totalWage.toLocaleString('vi-VN')}₫
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Chú giải vai trò & Khung giờ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 16, fontSize: 12, color: '#6b7280' }}>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
          <span style={{ fontWeight: 600 }}>Khung giờ hiện tại:</span>
          {shiftList.map(s => (
            <span key={s.id}>
              <strong>{s.name}</strong>: {s.startTime} – {s.endTime} ({calculateShiftHours(s.startTime, s.endTime)}h)
            </span>
          ))}
          <span style={{ color: '#b45309' }}>⚡ Ngày viền vàng: Nhân viên làm từ 2 ca</span>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span style={{ fontWeight: 600 }}>Vị trí trực:</span>
          {(Object.keys(roleInfo) as Role[]).map(r => (
            <span key={r} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: roleInfo[r].color }} />
              {roleInfo[r].label}
            </span>
          ))}
        </div>
      </div>

      {/* 5. Modal Cài đặt khung giờ ca */}
      {showConfigModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setShowConfigModal(false)}
        >
          <div
            style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 540, boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#111827' }}>
                  Cài Đặt Khung Giờ Ca — {storeName}
                </h3>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  Tùy chỉnh giờ bắt đầu và kết thúc. Hệ thống sẽ tự động cập nhật giờ công tính lương.
                </div>
              </div>
              <button onClick={() => setShowConfigModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {shiftList.map((shift, idx) => {
                const shiftHours = calculateShiftHours(shift.startTime, shift.endTime)

                return (
                  <div key={shift.id} style={{ display: 'grid', gridTemplateColumns: '120px 1fr 1fr 70px auto', gap: 8, alignItems: 'center', background: '#f8fafc', padding: '10px 12px', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <input
                      type="text"
                      value={shift.name}
                      onChange={e => {
                        const updated = [...shiftList]
                        updated[idx].name = e.target.value
                        setShiftList(updated)
                      }}
                      style={{ padding: '5px 8px', fontSize: 12.5, fontWeight: 700, border: '1px solid #cbd5e1', borderRadius: 5 }}
                    />

                    <div>
                      <span style={{ fontSize: 10.5, color: '#64748b', display: 'block' }}>Bắt đầu</span>
                      <input
                        type="time"
                        value={shift.startTime}
                        onChange={e => {
                          const updated = [...shiftList]
                          updated[idx].startTime = e.target.value
                          setShiftList(updated)
                        }}
                        style={{ width: '100%', padding: '4px 6px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 5 }}
                      />
                    </div>

                    <div>
                      <span style={{ fontSize: 10.5, color: '#64748b', display: 'block' }}>Kết thúc</span>
                      <input
                        type="time"
                        value={shift.endTime}
                        onChange={e => {
                          const updated = [...shiftList]
                          updated[idx].endTime = e.target.value
                          setShiftList(updated)
                        }}
                        style={{ width: '100%', padding: '4px 6px', fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 5 }}
                      />
                    </div>

                    <div style={{ textAlign: 'center' }}>
                      <span style={{ fontSize: 10.5, color: '#64748b', display: 'block' }}>Thời lượng</span>
                      <span style={{ fontSize: 12, fontWeight: 700, color: '#00a884' }}>{shiftHours}h</span>
                    </div>

                    {shiftList.length > 1 && (
                      <button
                        onClick={() => setShiftList(shiftList.filter(s => s.id !== shift.id))}
                        style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: 16, cursor: 'pointer', padding: '4px' }}
                        title="Xóa khung ca này"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                )
              })}

              <button
                onClick={() => {
                  const newId = `shift_${Date.now()}`
                  setShiftList([...shiftList, {
                    id: newId,
                    name: 'Ca Tối',
                    startTime: '18:00',
                    endTime: '23:00',
                    color: '#d97706',
                    bg: '#fef3c7',
                    border: '#fde68a'
                  }])
                }}
                style={{
                  background: '#f8fafc', border: '1.5px dashed #cbd5e1', borderRadius: 8,
                  padding: '9px', fontSize: 12.5, fontWeight: 600, color: '#00a884', cursor: 'pointer'
                }}
              >
                + Thêm khung ca mới (VD: Ca gãy, Ca đêm)
              </button>
            </div>

            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', background: '#fafbfc' }}>
              <button
                onClick={() => setShowConfigModal(false)}
                style={{
                  background: '#00a884', color: '#fff', border: 'none', padding: '7px 20px',
                  borderRadius: 6, fontSize: 12.5, fontWeight: 600, cursor: 'pointer'
                }}
              >
                Xác nhận & Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}