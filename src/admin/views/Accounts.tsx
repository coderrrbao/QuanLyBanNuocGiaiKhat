import { useEffect, useState } from 'react'
import { branch as branchApi, employee as employeeApi, role as roleApi, user as userApi } from '../lib/api'
import type { Store } from '../data/mockData'
import type { EmployeeRecord } from '../lib/api/employee'
import type { RoleRecord } from '../lib/api/role'
import type { UserRecord } from '../lib/api/user'

type AccountForm = {
  username: string
  pinCode: string
  displayName: string
  roleId: string
  branchId: string
  employeeId: string
  isActive: boolean
}

const emptyForm: AccountForm = {
  username: '',
  pinCode: '',
  displayName: '',
  roleId: '',
  branchId: '',
  employeeId: '',
  isActive: true,
}

const inputStyle = {
  width: '100%',
  height: 40,
  boxSizing: 'border-box' as const,
  border: '1px solid #d1d5db',
  borderRadius: 7,
  padding: '0 10px',
  fontSize: 13,
}

const labelStyle = { display: 'block', marginBottom: 6, fontSize: 12, fontWeight: 700, color: '#475569' }

function accountName(account: UserRecord) {
  return account.displayName?.trim() || 'Admin'
}

function accountScope(account: UserRecord) {
  if (!account.employeeId) return 'Toàn hệ thống'
  return account.branchName || 'Chưa gán chi nhánh'
}

export default function Accounts() {
  const [accounts, setAccounts] = useState<UserRecord[]>([])
  const [roles, setRoles] = useState<RoleRecord[]>([])
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [branches, setBranches] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('all')
  const [editing, setEditing] = useState<UserRecord | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [form, setForm] = useState<AccountForm>(emptyForm)

  useEffect(() => {
    let active = true
    Promise.all([
      userApi.findAll(),
      roleApi.findAll(),
      employeeApi.findAll(),
      branchApi.findAll({ limit: 1000 }),
    ])
      .then(([accountRows, roleRows, employeeRows, branchResult]) => {
        if (!active) return
        setAccounts(accountRows)
        setRoles(roleRows)
        setEmployees(employeeRows)
        setBranches(branchResult.data)
        setError('')
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu tài khoản.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredAccounts = accounts.filter(account => {
    const query = search.trim().toLocaleLowerCase('vi')
    const matchesSearch = !query || `${account.username} ${accountName(account)} ${account.employeeName ?? ''}`
      .toLocaleLowerCase('vi')
      .includes(query)
    return matchesSearch && (roleFilter === 'all' || account.roleId === Number(roleFilter))
  })

  const openCreate = () => {
    setEditing(null)
    setForm({ ...emptyForm, roleId: String(roles[0]?.roleId ?? '') })
    setIsCreating(true)
    setError('')
  }

  const openEdit = (account: UserRecord) => {
    setEditing(account)
    setForm({
      username: account.username,
      pinCode: '',
      displayName: account.displayName ?? '',
      roleId: String(account.roleId),
      branchId: account.branchId === null ? '' : String(account.branchId),
      employeeId: account.employeeId === null ? '' : String(account.employeeId),
      isActive: account.isActive,
    })
    setIsCreating(false)
    setError('')
  }

  const closeModal = () => {
    setEditing(null)
    setIsCreating(false)
    setError('')
  }

  const saveAccount = async () => {
    const username = form.username.trim().toLowerCase()
    if (username.length < 3 || !/^[a-zA-Z0-9._-]+$/.test(username)) {
      setError('Tên đăng nhập phải có ít nhất 3 ký tự và chỉ gồm chữ, số, dấu chấm, gạch dưới hoặc gạch ngang.')
      return
    }
    if (!form.roleId) {
      setError('Vui lòng chọn vai trò.')
      return
    }
    if (isCreating && !/^\d{4,8}$/.test(form.pinCode)) {
      setError('Mã PIN phải gồm 4 đến 8 chữ số.')
      return
    }
    if (!isCreating && form.pinCode && !/^\d{4,8}$/.test(form.pinCode)) {
      setError('Mã PIN mới phải gồm 4 đến 8 chữ số.')
      return
    }

    const employeeId = form.employeeId ? Number(form.employeeId) : null
    const selectedEmployee = employees.find(employee => employee.employeeId === employeeId)
    if (form.branchId && (!selectedEmployee || selectedEmployee.branchId !== Number(form.branchId))) {
      setError('Vui lòng chọn nhân viên thuộc chi nhánh đã chọn.')
      return
    }
    if (selectedRole?.roleCode.toUpperCase() === 'MANAGER' && !selectedEmployee) {
      setError('Tài khoản quản lý phải được gắn với nhân viên và chi nhánh.')
      return
    }
    const displayName = form.displayName.trim() || selectedEmployee?.fullName || 'Admin'
    setSaving(true)
    setError('')
    try {
      const saved = isCreating
        ? await userApi.create({
          username,
          pinCode: form.pinCode,
          roleId: Number(form.roleId),
          employeeId,
          displayName,
          isActive: form.isActive,
        })
        : await userApi.update(editing!.userId, {
          username,
          roleId: Number(form.roleId),
          employeeId,
          displayName,
          isActive: form.isActive,
          ...(form.pinCode && { pinCode: form.pinCode }),
        })
      setAccounts(previous => isCreating
        ? [saved, ...previous]
        : previous.map(account => account.userId === saved.userId ? saved : account))
      closeModal()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được tài khoản.')
    } finally {
      setSaving(false)
    }
  }

  const deleteAccount = async (account: UserRecord) => {
    if (account.username.toLowerCase() === 'admin') {
      setError('Không thể xóa tài khoản admin mặc định.')
      return
    }
    if (!window.confirm(`Vô hiệu hóa tài khoản "${account.username}"?`)) return
    setError('')
    try {
      await userApi.delete(account.userId)
      setAccounts(previous => previous.filter(item => item.userId !== account.userId))
      if (editing?.userId === account.userId) closeModal()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể vô hiệu hóa tài khoản.')
    }
  }

  const activeCount = accounts.filter(account => account.isActive).length
  const linkedEmployeeIds = new Set(accounts
    .filter(account => account.userId !== editing?.userId && account.employeeId !== null)
    .map(account => account.employeeId))
  const availableEmployees = employees.filter(employee => (
    !linkedEmployeeIds.has(employee.employeeId)
    && (!form.branchId || employee.branchId === Number(form.branchId))
  ))
  const selectedRole = roles.find(role => role.roleId === Number(form.roleId))

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0, color: '#111827' }}>Quản lý tài khoản</h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>Cấp và chỉnh sửa tài khoản quản trị, tài khoản quản lý cửa hàng cùng phạm vi chi nhánh.</p>
        </div>
        <button onClick={openCreate} style={{ height: 40, border: 'none', borderRadius: 8, padding: '0 16px', background: '#0ea5a0', color: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
          + Thêm tài khoản
        </button>
      </div>

      {error && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 12px' }}>{error}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 18 }}>
        {[
          ['Tổng tài khoản', accounts.length, '#0ea5a0'],
          ['Đang hoạt động', activeCount, '#10b981'],
          ['Đã khóa', accounts.length - activeCount, '#ef4444'],
        ].map(([label, value, color]) => (
          <div key={String(label)} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 9, padding: '14px 16px' }}>
            <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', fontWeight: 700 }}>{label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: String(color), marginTop: 4 }}>{value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: 10, padding: 14, borderBottom: '1px solid #e5e7eb', flexWrap: 'wrap' }}>
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm tên hoặc tên đăng nhập..." style={{ ...inputStyle, width: 260, maxWidth: '100%' }} />
          <select value={roleFilter} onChange={event => setRoleFilter(event.target.value)} style={{ ...inputStyle, width: 220 }}>
            <option value="all">Tất cả vai trò</option>
            {roles.map(role => <option key={role.roleId} value={role.roleId}>{role.roleName}</option>)}
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 760 }}>
            <thead>
              <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
                <th style={{ padding: 12, textAlign: 'left' }}>Tài khoản</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Tên đăng nhập</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Vai trò</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Nhân viên / phạm vi</th>
                <th style={{ padding: 12, textAlign: 'left' }}>Trạng thái</th>
                <th style={{ padding: 12, textAlign: 'right' }}>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Đang tải tài khoản...</td></tr>}
              {!loading && filteredAccounts.map(account => (
                <tr key={account.userId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: 12 }}><strong>{accountName(account)}</strong></td>
                  <td style={{ padding: 12, fontFamily: 'monospace' }}>{account.username}</td>
                  <td style={{ padding: 12 }}>{account.roleName}</td>
                  <td style={{ padding: 12 }}>
                    <div>{account.employeeName || 'Không gắn nhân viên'}</div>
                    <div style={{ color: '#64748b', fontSize: 11 }}>{accountScope(account)}</div>
                  </td>
                  <td style={{ padding: 12 }}>
                    <span style={{ borderRadius: 999, padding: '3px 8px', fontSize: 11, fontWeight: 700, background: account.isActive ? '#dcfce7' : '#fee2e2', color: account.isActive ? '#15803d' : '#b91c1c' }}>
                      {account.isActive ? 'Đang hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td style={{ padding: 12, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button onClick={() => openEdit(account)} style={{ marginRight: 6, border: '1px solid #0ea5a0', background: '#ecfdf5', color: '#047857', borderRadius: 6, padding: '6px 9px', cursor: 'pointer' }}>Sửa</button>
                    <button onClick={() => void deleteAccount(account)} disabled={account.username.toLowerCase() === 'admin'} style={{ border: '1px solid #fecaca', background: '#fff', color: '#dc2626', borderRadius: 6, padding: '6px 9px', cursor: account.username.toLowerCase() === 'admin' ? 'not-allowed' : 'pointer', opacity: account.username.toLowerCase() === 'admin' ? 0.5 : 1 }}>
                      Vô hiệu hóa
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && filteredAccounts.length === 0 && <tr><td colSpan={6} style={{ padding: 32, textAlign: 'center', color: '#94a3b8' }}>Không tìm thấy tài khoản phù hợp.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {(isCreating || editing) && (
        <div onMouseDown={closeModal} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <div onMouseDown={event => event.stopPropagation()} style={{ width: 'min(560px, 100%)', maxHeight: '90vh', overflowY: 'auto', background: '#fff', borderRadius: 12, boxShadow: '0 24px 80px rgba(15,23,42,0.25)' }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid #e5e7eb' }}>
              <h2 style={{ margin: 0, fontSize: 17 }}>{isCreating ? 'Thêm tài khoản' : 'Chỉnh sửa tài khoản'}</h2>
            </div>
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <label>
                <span style={labelStyle}>Tên đăng nhập *</span>
                <input value={form.username} onChange={event => setForm({ ...form, username: event.target.value })} autoComplete="username" style={inputStyle} />
              </label>
              <label>
                <span style={labelStyle}>Tên hiển thị</span>
                <input value={form.displayName} onChange={event => setForm({ ...form, displayName: event.target.value })} style={inputStyle} placeholder="Mặc định: Admin hoặc tên nhân viên" />
              </label>
              <label>
                <span style={labelStyle}>{isCreating ? 'Mã PIN *' : 'Mã PIN mới'}</span>
                <input type="password" inputMode="numeric" maxLength={8} value={form.pinCode} onChange={event => setForm({ ...form, pinCode: event.target.value.replace(/\D/g, '') })} autoComplete="new-password" style={inputStyle} placeholder={isCreating ? '4–8 chữ số' : 'Để trống nếu không đổi'} />
              </label>
              <label>
                <span style={labelStyle}>Vai trò *</span>
                <select value={form.roleId} onChange={event => {
                  const roleId = event.target.value
                  const nextRole = roles.find(role => role.roleId === Number(roleId))
                  const nextIsManager = nextRole?.roleCode.toUpperCase() === 'MANAGER'
                  const currentEmployee = employees.find(employee => employee.employeeId === Number(form.employeeId))
                  setForm({
                    ...form,
                    roleId,
                    employeeId: nextIsManager && currentEmployee?.roleId !== nextRole?.roleId
                      ? ''
                      : form.employeeId,
                  })
                }} style={inputStyle}>
                  <option value="">Chọn vai trò</option>
                  {roles.map(role => <option key={role.roleId} value={role.roleId}>{role.roleName} ({role.roleCode})</option>)}
                </select>
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                <span style={labelStyle}>Chi nhánh BrewLite</span>
                <select
                  value={form.branchId}
                  onChange={event => setForm({ ...form, branchId: event.target.value, employeeId: '' })}
                  style={inputStyle}
                >
                  <option value="">Tất cả chi nhánh / chưa chọn</option>
                  {branches.map(branch => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                <span style={labelStyle}>Nhân viên liên kết (không bắt buộc)</span>
                <select
                  value={form.employeeId}
                  onChange={event => setForm({ ...form, employeeId: event.target.value })}
                  style={inputStyle}
                >
                  <option value="">Không gắn nhân viên (Admin)</option>
                  {availableEmployees.map(employee => (
                    <option key={employee.employeeId} value={employee.employeeId}>
                      {employee.employeeCode} — {employee.fullName}
                    </option>
                  ))}
                  {availableEmployees.length === 0 && form.branchId && (
                    <option value="" disabled>Chi nhánh này chưa có nhân viên khả dụng</option>
                  )}
                </select>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, gridColumn: '1 / -1' }}>
                <input type="checkbox" checked={form.isActive} onChange={event => setForm({ ...form, isActive: event.target.checked })} />
                Tài khoản được phép đăng nhập
              </label>
              {error && <p role="alert" style={{ color: '#b91c1c', margin: 0, gridColumn: '1 / -1', fontSize: 12 }}>{error}</p>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid #e5e7eb' }}>
              {!isCreating && editing && editing.username.toLowerCase() !== 'admin' && (
                <button onClick={() => void deleteAccount(editing)} disabled={saving} style={{ marginRight: 'auto', border: '1px solid #fecaca', background: '#fff', color: '#dc2626', borderRadius: 7, padding: '0 12px', height: 38, cursor: 'pointer' }}>Vô hiệu hóa</button>
              )}
              <button onClick={closeModal} style={{ height: 38, border: '1px solid #d1d5db', background: '#fff', borderRadius: 7, padding: '0 14px', cursor: 'pointer' }}>Hủy</button>
              <button disabled={saving || roles.length === 0} onClick={() => void saveAccount()} style={{ height: 38, border: 'none', background: '#0ea5a0', color: '#fff', borderRadius: 7, padding: '0 14px', fontWeight: 700, cursor: 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu tài khoản'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
