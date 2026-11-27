import { useEffect, useMemo, useState } from 'react'
import { branch as branchApi, employee as employeeApi, role as roleApi } from '../lib/api'
import type { EmployeeRecord } from '../lib/api/employee'
import type { RoleRecord } from '../lib/api/role'
import type { Store } from '../data/mockData'

type EmployeeForm = {
  fullName: string
  employeeCode: string
  phoneNumber: string
  roleId: string
  branchId: string
  gender: 'male' | 'female' | 'other'
  dob: string
  pinCode: string
  imageUrl: string
  hourlyWage: string
}

type EmployeeModal = {
  mode: 'create' | 'view' | 'edit'
  employee: EmployeeRecord | null
}

const emptyForm = (): EmployeeForm => ({
  fullName: '',
  employeeCode: `EMP-${Date.now()}`,
  phoneNumber: '',
  roleId: '',
  branchId: '',
  gender: 'other',
  dob: '',
  pinCode: '',
  imageUrl: '',
  hourlyWage: '',
})

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box' as const,
  height: 40,
  padding: '0 10px',
  border: '1px solid #d1d5db',
  borderRadius: 7,
  fontSize: 13,
}

const labelStyle = { display: 'block', marginBottom: 6, color: '#475569', fontSize: 12, fontWeight: 700 }

function toForm(employee: EmployeeRecord): EmployeeForm {
  return {
    fullName: employee.fullName,
    employeeCode: employee.employeeCode,
    phoneNumber: employee.phoneNumber,
    roleId: String(employee.roleId ?? ''),
    branchId: employee.branchId === null ? '' : String(employee.branchId),
    gender: employee.gender ?? 'other',
    dob: employee.dob?.slice(0, 10) ?? '',
    pinCode: '',
    imageUrl: employee.imageUrl ?? '',
    hourlyWage: employee.hourlyWage === null ? '' : String(employee.hourlyWage),
  }
}

export default function Employees() {
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [roles, setRoles] = useState<RoleRecord[]>([])
  const [branches, setBranches] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [branchFilter, setBranchFilter] = useState('all')
  const [modal, setModal] = useState<EmployeeModal | null>(null)
  const [form, setForm] = useState<EmployeeForm>(emptyForm())

  useEffect(() => {
    let active = true
    Promise.all([
      employeeApi.findAll(),
      roleApi.findAll(),
      branchApi.findAll({ limit: 100 }),
    ])
      .then(([employeeRows, roleRows, branchResult]) => {
        if (!active) return
        setEmployees(employeeRows)
        setRoles(roleRows)
        setBranches(branchResult.data)
        setError('')
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu nhân viên.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const roleNames = useMemo(() => new Map(roles.map(role => [role.roleId, role.roleName])), [roles])
  const branchNames = useMemo(() => new Map(branches.map(branch => [branch.id, branch.name])), [branches])
  const filteredEmployees = employees.filter(employee => {
    const query = search.trim().toLocaleLowerCase('vi')
    const matchesSearch = !query || `${employee.employeeCode} ${employee.fullName} ${employee.phoneNumber}`
      .toLocaleLowerCase('vi')
      .includes(query)
    return matchesSearch && (branchFilter === 'all' || String(employee.branchId ?? '') === branchFilter)
  })

  const openCreate = () => {
    const nextForm = emptyForm()
    nextForm.roleId = String(roles[0]?.roleId ?? '')
    nextForm.branchId = String(branches.find(branch => branch.type === 'retail')?.id ?? '')
    setForm(nextForm)
    setModal({ mode: 'create', employee: null })
    setError('')
  }

  const openView = (employee: EmployeeRecord) => {
    setForm(toForm(employee))
    setModal({ mode: 'view', employee })
    setError('')
  }

  const saveEmployee = async () => {
    if (form.fullName.trim().length < 2) {
      setError('Họ tên phải có ít nhất 2 ký tự.')
      return
    }
    if (!/^0[35789]\d{8}$/.test(form.phoneNumber.trim())) {
      setError('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng đầu số hợp lệ.')
      return
    }
    if (!form.roleId) {
      setError('Vui lòng chọn vai trò.')
      return
    }
    if (modal?.mode === 'create' && !/^\d{4,8}$/.test(form.pinCode)) {
      setError('Mã PIN phải gồm 4 đến 8 chữ số.')
      return
    }
    if (modal?.mode === 'edit' && form.pinCode && !/^\d{4,8}$/.test(form.pinCode)) {
      setError('Mã PIN mới phải gồm 4 đến 8 chữ số.')
      return
    }

    setSaving(true)
    setError('')
    try {
      const common = {
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        roleId: Number(form.roleId),
        branchId: form.branchId ? Number(form.branchId) : null,
        gender: form.gender,
        dob: form.dob || null,
        hourlyWage: form.hourlyWage === '' ? null : Number(form.hourlyWage),
        ...(form.imageUrl.trim() && { imageUrl: form.imageUrl.trim() }),
      }
      const saved = modal?.mode === 'create'
        ? await employeeApi.create({
          ...common,
          employeeCode: form.employeeCode.trim().toUpperCase(),
          pinCode: form.pinCode,
        })
        : await employeeApi.updateByCode(modal!.employee!.employeeCode, {
          ...common,
          ...(form.pinCode && { pinCode: form.pinCode }),
        })
      setEmployees(previous => modal?.mode === 'create'
        ? [saved, ...previous]
        : previous.map(employee => employee.employeeId === saved.employeeId ? saved : employee))
      setModal(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được hồ sơ nhân viên.')
    } finally {
      setSaving(false)
    }
  }

  const deleteEmployee = async () => {
    if (!modal?.employee) return
    if (!window.confirm(`Vô hiệu hóa hồ sơ nhân viên "${modal.employee.fullName}"?`)) return
    setError('')
    try {
      await employeeApi.deleteByCode(modal.employee.employeeCode)
      setEmployees(previous => previous.filter(employee => employee.employeeId !== modal.employee?.employeeId))
      setModal(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể vô hiệu hóa hồ sơ nhân viên.')
    }
  }

  const isEditing = modal?.mode === 'create' || modal?.mode === 'edit'

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1150, color: '#1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>Quản trị Nhân sự</h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>Hồ sơ hiển thị theo các trường hiện có trong cơ sở dữ liệu.</p>
        </div>
        <button onClick={openCreate} className="btn btn-primary">+ Thêm nhân viên</button>
      </div>

      <p style={{ color: '#64748b', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px', fontSize: 12, margin: '0 0 14px' }}>
        Địa chỉ, lương và chấm công chưa có trường tương ứng trong bảng employee.
      </p>
      {error && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 12px' }}>{error}</p>}

      <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 12 }}>
        <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm mã, họ tên hoặc số điện thoại..." style={{ ...inputStyle, width: 300, maxWidth: '100%' }} />
        <select value={branchFilter} onChange={event => setBranchFilter(event.target.value)} style={{ ...inputStyle, width: 240 }}>
          <option value="all">Tất cả chi nhánh</option>
          <option value="">Chưa gán chi nhánh</option>
          {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
        </select>
        <span style={{ marginLeft: 'auto', alignSelf: 'center', color: '#64748b', fontSize: 12 }}>Đang hiển thị {filteredEmployees.length} nhân viên</span>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflowX: 'auto' }}>
        <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: 12, textAlign: 'left' }}>Nhân viên</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Vai trò</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Chi nhánh</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Điện thoại</th>
              <th style={{ padding: 12, textAlign: 'left' }}>Ngày sinh</th>
              <th style={{ padding: 12, textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Đang tải nhân viên...</td></tr>}
            {!loading && filteredEmployees.map(employee => (
              <tr key={employee.employeeId} onClick={() => openView(employee)} style={{ borderBottom: '1px solid #f1f5f9', cursor: 'pointer' }}>
                <td style={{ padding: 12 }}>
                  <strong>{employee.fullName}</strong>
                  <div style={{ color: '#64748b', fontFamily: 'monospace', fontSize: 11 }}>{employee.employeeCode}</div>
                </td>
                <td style={{ padding: 12 }}>{employee.roleId === null ? 'Chưa gán vai trò' : roleNames.get(employee.roleId) ?? 'Chưa gán vai trò'}</td>
                <td style={{ padding: 12 }}>{employee.branchId === null ? 'Chưa gán' : branchNames.get(employee.branchId) ?? `Chi nhánh ${employee.branchId}`}</td>
                <td style={{ padding: 12, fontFamily: 'monospace' }}>{employee.phoneNumber}</td>
                <td style={{ padding: 12 }}>{employee.dob?.slice(0, 10) || '—'}</td>
                <td style={{ padding: 12, textAlign: 'right' }}>
                  <button className="btn btn-secondary" onClick={event => { event.stopPropagation(); openView(employee) }}>Chi tiết</button>
                </td>
              </tr>
            ))}
            {!loading && filteredEmployees.length === 0 && <tr><td colSpan={6} style={{ padding: 28, textAlign: 'center', color: '#94a3b8' }}>Không có nhân viên phù hợp.</td></tr>}
          </tbody>
        </table>
      </div>

      {modal && (
        <div onMouseDown={() => setModal(null)} style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,.45)', display: 'grid', placeItems: 'center', padding: 16 }}>
          <div onMouseDown={event => event.stopPropagation()} style={{ background: '#fff', width: 'min(600px, 100%)', maxHeight: '90vh', overflowY: 'auto', borderRadius: 12 }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 17 }}>
                  {modal.mode === 'create' ? 'Thêm nhân viên' : modal.mode === 'edit' ? 'Chỉnh sửa nhân viên' : 'Chi tiết nhân viên'}
                </h2>
                {modal.employee && <span style={{ color: '#64748b', fontFamily: 'monospace', fontSize: 11 }}>{modal.employee.employeeCode}</span>}
              </div>
              <button onClick={() => setModal(null)} style={{ border: 0, background: 'transparent', fontSize: 20, cursor: 'pointer' }}>×</button>
            </div>
            <div style={{ padding: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <label>
                <span style={labelStyle}>Họ và tên *</span>
                <input disabled={!isEditing} value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} style={inputStyle} />
              </label>
              <label>
                <span style={labelStyle}>Số điện thoại *</span>
                <input disabled={!isEditing} value={form.phoneNumber} onChange={event => setForm({ ...form, phoneNumber: event.target.value })} style={inputStyle} />
              </label>
              <label>
                <span style={labelStyle}>Vai trò *</span>
                <select disabled={!isEditing} value={form.roleId} onChange={event => setForm({ ...form, roleId: event.target.value })} style={inputStyle}>
                  <option value="">Chọn vai trò</option>
                  {roles.map(role => <option key={role.roleId} value={role.roleId}>{role.roleName}</option>)}
                </select>
              </label>
              <label>
                <span style={labelStyle}>Chi nhánh</span>
                <select disabled={!isEditing} value={form.branchId} onChange={event => setForm({ ...form, branchId: event.target.value })} style={inputStyle}>
                  <option value="">Chưa gán chi nhánh</option>
                  {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </label>
              <label>
                <span style={labelStyle}>Giới tính</span>
                <select disabled={!isEditing} value={form.gender} onChange={event => setForm({ ...form, gender: event.target.value as EmployeeForm['gender'] })} style={inputStyle}>
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </label>
              <label>
                <span style={labelStyle}>Ngày sinh</span>
                <input disabled={!isEditing} type="date" value={form.dob} onChange={event => setForm({ ...form, dob: event.target.value })} style={inputStyle} />
              </label>
              <label>
                <span style={labelStyle}>Lương theo giờ (VNĐ)</span>
                <input disabled={!isEditing} type="number" min="0" step="1000" value={form.hourlyWage} onChange={event => setForm({ ...form, hourlyWage: event.target.value })} style={inputStyle} placeholder="Để trống nếu chưa cấu hình" />
              </label>
              <label style={{ gridColumn: '1 / -1' }}>
                <span style={labelStyle}>Ảnh hồ sơ (URL)</span>
                <input disabled={!isEditing} type="url" value={form.imageUrl} onChange={event => setForm({ ...form, imageUrl: event.target.value })} style={inputStyle} placeholder="https://..." />
              </label>
              {isEditing && (
                <>
                  {modal.mode === 'create' && (
                    <label>
                      <span style={labelStyle}>Mã nhân viên</span>
                      <input disabled value={form.employeeCode} style={inputStyle} />
                    </label>
                  )}
                  <label>
                    <span style={labelStyle}>{modal.mode === 'create' ? 'Mã PIN *' : 'Mã PIN mới'}</span>
                    <input type="password" inputMode="numeric" maxLength={8} value={form.pinCode} onChange={event => setForm({ ...form, pinCode: event.target.value.replace(/\D/g, '') })} style={inputStyle} placeholder={modal.mode === 'create' ? '4–8 chữ số' : 'Để trống nếu không đổi'} />
                  </label>
                </>
              )}
              {error && <p role="alert" style={{ color: '#b91c1c', gridColumn: '1 / -1', margin: 0, fontSize: 12 }}>{error}</p>}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '14px 20px', borderTop: '1px solid #e5e7eb' }}>
              {modal.mode === 'view' && (
                <button onClick={() => setModal({ ...modal, mode: 'edit' })} style={{ marginRight: 'auto', height: 38, border: '1px solid #0ea5a0', color: '#047857', background: '#ecfdf5', borderRadius: 7, padding: '0 14px', cursor: 'pointer' }}>Chỉnh sửa</button>
              )}
              {modal.mode !== 'create' && modal.mode !== 'view' && (
                <button onClick={() => void deleteEmployee()} disabled={saving} style={{ marginRight: 'auto', height: 38, border: '1px solid #fecaca', color: '#dc2626', background: '#fff', borderRadius: 7, padding: '0 14px', cursor: 'pointer' }}>Vô hiệu hóa</button>
              )}
              <button onClick={() => setModal(null)} style={{ height: 38, border: '1px solid #d1d5db', background: '#fff', borderRadius: 7, padding: '0 14px', cursor: 'pointer' }}>{isEditing ? 'Hủy' : 'Đóng'}</button>
              {isEditing && <button onClick={() => void saveEmployee()} disabled={saving} style={{ height: 38, border: 0, background: '#0ea5a0', color: '#fff', borderRadius: 7, padding: '0 14px', fontWeight: 700, cursor: 'pointer' }}>{saving ? 'Đang lưu...' : 'Lưu hồ sơ'}</button>}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
