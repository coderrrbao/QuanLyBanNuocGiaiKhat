import { useState, ChangeEvent } from 'react'
import { stores } from '../data/mockData'

export type Employee = {
  employeeId: number
  employeeCode: string
  roleId: number
  roleName: string
  branchId: number | null
  branchName: string
  fullName: string
  gender: 'Nam' | 'Nữ' | 'Khác'
  dob: string
  phoneNumber: string
  address: string
  jobTitle: string
  pinCode: string
  imageUrl: string
  hourlyWage: number
  startDate: string
  totalShifts: number
  totalHours: number
  status: 'active' | 'inactive'
}

const initialEmployees: Employee[] = [
  {
    employeeId: 1,
    employeeCode: 'EMP00001',
    roleId: 1,
    roleName: 'Chủ chuỗi',
    branchId: null,
    branchName: 'Trụ sở chính (HQ)',
    fullName: 'Nguyễn Văn Chủ',
    gender: 'Nam',
    dob: '1988-04-12',
    phoneNumber: '0903112233',
    address: '128 Hai Bà Trưng, Phường Bến Nghé, Q.1, TP.HCM',
    jobTitle: 'Chủ chuỗi · Toàn quyền',
    pinCode: '9999',
    imageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80',
    hourlyWage: 50000,
    startDate: '2024-01-01',
    totalShifts: 40,
    totalHours: 180,
    status: 'active',
  },
  {
    employeeId: 2,
    employeeCode: 'EMP00002',
    roleId: 2,
    roleName: 'Quản lý cơ sở',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    fullName: 'Trần Thị Mai',
    gender: 'Nữ',
    dob: '1995-08-20',
    phoneNumber: '0918223344',
    address: '45/12 Nguyễn Thị Minh Khai, P. Đa Kao, Q.1, TP.HCM',
    jobTitle: 'Cửa hàng trưởng',
    pinCode: '1234',
    imageUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80',
    hourlyWage: 42000,
    startDate: '2024-03-15',
    totalShifts: 26,
    totalHours: 168,
    status: 'active',
  },
  {
    employeeId: 3,
    employeeCode: 'EMP00003',
    roleId: 3,
    roleName: 'Thu ngân',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    fullName: 'Lê Hoàng Nam',
    gender: 'Nam',
    dob: '2001-11-05',
    phoneNumber: '0977889900',
    address: '88 Trần Hưng Đạo, P. Cầu Ông Lãnh, Q.1, TP.HCM',
    jobTitle: 'Thu ngân chính',
    pinCode: '2580',
    imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80',
    hourlyWage: 28000,
    startDate: '2024-06-01',
    totalShifts: 22,
    totalHours: 132,
    status: 'active',
  },
  {
    employeeId: 4,
    employeeCode: 'EMP00004',
    roleId: 4,
    roleName: 'Pha chế (Bartender)',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    fullName: 'Phạm Minh Tuấn',
    gender: 'Nam',
    dob: '2002-02-18',
    phoneNumber: '0933445566',
    address: '102 Bùi Viện, P. Phạm Ngũ Lão, Q.1, TP.HCM',
    jobTitle: 'Barista trưởng ca',
    pinCode: '1357',
    imageUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80',
    hourlyWage: 30000,
    startDate: '2024-05-10',
    totalShifts: 24,
    totalHours: 144,
    status: 'active',
  },
  {
    employeeId: 5,
    employeeCode: 'EMP00005',
    roleId: 2,
    roleName: 'Quản lý cơ sở',
    branchId: 3,
    branchName: 'Cơ sở 2 – P.Nhuận',
    fullName: 'Đặng Thảo Vy',
    gender: 'Nữ',
    dob: '1997-09-14',
    phoneNumber: '0945667788',
    address: '215 Phan Xích Long, P.2, Q. Phú Nhuận, TP.HCM',
    jobTitle: 'Cửa hàng trưởng',
    pinCode: '4567',
    imageUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&auto=format&fit=crop&q=80',
    hourlyWage: 40000,
    startDate: '2024-07-01',
    totalShifts: 25,
    totalHours: 155,
    status: 'active',
  },
]

export default function Employees() {
  const [employeeList, setEmployeeList] = useState<Employee[]>(initialEmployees)
  const [filterBranch, setFilterBranch] = useState<string>('all')

  // Modal thêm mới
  const [showAdd, setShowAdd] = useState(false)
  const [addForm, setAddForm] = useState({
    fullName: '',
    gender: 'Nam' as 'Nam' | 'Nữ' | 'Khác',
    dob: '2001-01-01',
    phoneNumber: '',
    address: '',
    jobTitle: 'Thu ngân chính',
    roleId: 3,
    branchId: 2,
    hourlyWage: 25000,
    startDate: new Date().toISOString().slice(0, 10),
    pinCode: '',
    imageUrl: '',
  })

  // Modal Chi tiết & Chỉnh sửa
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState<Employee | null>(null)

  const filteredEmployees = employeeList.filter(e => {
    if (filterBranch !== 'all' && e.branchId?.toString() !== filterBranch) return false
    return true
  })

  // Đọc file ảnh sang chuỗi Base64
  const handleImageFileChange = (e: ChangeEvent<HTMLInputElement>, isEditMode: boolean = false) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onloadend = () => {
      const base64Data = reader.result as string
      if (isEditMode && editForm) {
        setEditForm({ ...editForm, imageUrl: base64Data })
      } else {
        setAddForm(prev => ({ ...prev, imageUrl: base64Data }))
      }
    }
    reader.readAsDataURL(file)
  }

  // Mở modal xem chi tiết
  const handleOpenDetail = (emp: Employee) => {
    setSelectedEmp(emp)
    setEditForm({ ...emp })
    setIsEditing(false)
  }

  // Lưu chỉnh sửa nhân viên
  const handleSaveEdit = () => {
    if (!editForm) return
    const updatedStore = stores.find(s => s.id === editForm.branchId)
    const finalUpdated: Employee = {
      ...editForm,
      branchName: editForm.branchId === null ? 'Trụ sở chính (HQ)' : (updatedStore?.name || editForm.branchName)
    }

    setEmployeeList(prev => prev.map(e => e.employeeId === finalUpdated.employeeId ? finalUpdated : e))
    setSelectedEmp(finalUpdated)
    setIsEditing(false)
  }

  // Thêm mới nhân sự
  const handleCreate = () => {
    if (!addForm.fullName.trim()) {
      alert('Vui lòng nhập họ và tên nhân viên!')
      return
    }

    const newId = employeeList.length > 0 ? Math.max(...employeeList.map(e => e.employeeId)) + 1 : 1
    const selectedStore = stores.find(s => s.id === Number(addForm.branchId))

    const newEmp: Employee = {
      employeeId: newId,
      employeeCode: `EMP${String(newId).padStart(5, '0')}`,
      fullName: addForm.fullName.trim(),
      gender: addForm.gender,
      dob: addForm.dob || '2000-01-01',
      phoneNumber: addForm.phoneNumber.trim() || '—',
      address: addForm.address.trim() || 'TP. Hồ Chí Minh',
      roleId: Number(addForm.roleId),
      roleName: addForm.jobTitle,
      jobTitle: addForm.jobTitle,
      branchId: Number(addForm.branchId),
      branchName: selectedStore?.name || 'Cơ sở',
      pinCode: addForm.pinCode || '1234',
      imageUrl: addForm.imageUrl,
      hourlyWage: Number(addForm.hourlyWage) || 25000,
      startDate: addForm.startDate,
      totalShifts: 0,
      totalHours: 0,
      status: 'active',
    }

    setEmployeeList([newEmp, ...employeeList])
    setShowAdd(false)
    setAddForm({
      fullName: '',
      gender: 'Nam',
      dob: '2001-01-01',
      phoneNumber: '',
      address: '',
      jobTitle: 'Thu ngân chính',
      roleId: 3,
      branchId: 2,
      hourlyWage: 25000,
      startDate: new Date().toISOString().slice(0, 10),
      pinCode: '',
      imageUrl: '',
    })
  }

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 1150, color: '#1f2937' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 }}>Quản trị Nhân sự</h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '3px 0 0' }}>Bấm vào nhân viên để xem chi tiết hồ sơ, đối soát Face ID hoặc chỉnh sửa</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>+ Thêm nhân viên</button>
      </div>

      {/* Bộ lọc chi nhánh */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10 }}>
        <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Lọc theo chi nhánh:</label>
        <select
          value={filterBranch}
          onChange={e => setFilterBranch(e.target.value)}
          style={{ padding: '5px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
        >
          <option value="all">Tất cả chi nhánh</option>
          <option value="1">Kho Tổng Trung Tâm</option>
          <option value="2">Cơ sở 1 – Q.1</option>
          <option value="3">Cơ sở 2 – P.Nhuận</option>
        </select>
        <div style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>
          Đang hiển thị <strong>{filteredEmployees.length}</strong> nhân sự
        </div>
      </div>

      {/* Bảng danh sách nhân viên */}
      <div className="card-scroll" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ minWidth: 840, width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Nhân viên</th>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Cơ sở</th>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Số điện thoại</th>
              <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Mã PIN</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Lương/giờ</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Tổng ca</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Giờ làm</th>
              <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Trạng thái</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', width: 90 }}></th>
            </tr>
          </thead>
          <tbody>
            {filteredEmployees.map((e) => (
              <tr 
                key={e.employeeId} 
                onClick={() => handleOpenDetail(e)}
                style={{ borderBottom: '1px solid #f3f4f6', cursor: 'pointer', transition: 'background 0.15s' }}
                onMouseEnter={ev => (ev.currentTarget.style.background = '#f9fafb')}
                onMouseLeave={ev => (ev.currentTarget.style.background = 'transparent')}
              >
                <td style={{ padding: '10px 16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{
                      width: 38, height: 48, borderRadius: 6, overflow: 'hidden',
                      background: '#f0fdfa', border: '1px solid #ccfbf1',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, fontWeight: 700, color: '#0d9488', fontSize: 13
                    }}>
                      {e.imageUrl ? (
                        <img
                          src={e.imageUrl}
                          alt={e.fullName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(ev) => { (ev.target as HTMLElement).style.display = 'none' }}
                        />
                      ) : (
                        e.fullName.split(' ').pop()?.charAt(0) || 'N'
                      )}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{e.fullName}</div>
                      <div style={{ fontSize: 11, color: '#6b7280' }}>
                        <span style={{ fontFamily: 'monospace', color: '#9ca3af', marginRight: 6 }}>{e.employeeCode}</span>
                        <span>{e.jobTitle}</span>
                      </div>
                    </div>
                  </div>
                </td>

                <td style={{ padding: '10px 16px', color: '#4b5563', fontSize: 12.5 }}>
                  {e.branchName}
                </td>

                <td className="mono" style={{ padding: '10px 16px', fontSize: 12, color: '#374151' }}>
                  {e.phoneNumber}
                </td>

                <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                  <span className="mono" style={{ background: '#f3f4f6', color: '#374151', padding: '2px 6px', borderRadius: 4, fontSize: 11, letterSpacing: '0.1em' }}>
                    {e.pinCode ? '••••' : '—'}
                  </span>
                </td>

                <td className="mono" style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 500, color: '#111827' }}>
                  {e.hourlyWage.toLocaleString('vi-VN')}₫
                </td>

                <td className="mono" style={{ padding: '10px 16px', textAlign: 'right', color: '#4b5563' }}>
                  {e.totalShifts}
                </td>

                <td className="mono" style={{ padding: '10px 16px', textAlign: 'right', color: '#4b5563' }}>
                  {e.totalHours}h
                </td>

                <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                  <span style={{
                    fontSize: 11, fontWeight: 500, padding: '2px 8px', borderRadius: 4,
                    background: e.status === 'active' ? '#ecfdf5' : '#f3f4f6',
                    color: e.status === 'active' ? '#047857' : '#6b7280',
                  }}>
                    {e.status === 'active' ? 'Đang làm' : 'Nghỉ'}
                  </span>
                </td>

                <td style={{ padding: '10px 16px', textAlign: 'right' }}>
                  <button 
                    onClick={(ev) => {
                      ev.stopPropagation()
                      handleOpenDetail(e)
                      setIsEditing(true)
                    }}
                    className="btn btn-secondary" 
                    style={{ fontSize: 11, padding: '4px 10px' }}
                  >
                    Chi tiết
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* =========================================================
          MODAL XEM CHI TIẾT & SỬA TRỰC TIẾP
      ========================================================= */}
      {selectedEmp && editForm && (
        <div
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16
          }}
          onClick={() => setSelectedEmp(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 10, width: '100%', maxWidth: 560,
              maxHeight: '98vh', display: 'flex', flexDirection: 'column',
              boxShadow: '0 20px 60px rgba(0,0,0,0.18)', overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexShrink: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: 16 }}>👤</span>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>
                    {isEditing ? 'Chỉnh sửa hồ sơ nhân viên' : 'Chi tiết hồ sơ nhân sự'}
                  </h2>
                  <span style={{ fontSize: 11.5, color: '#9ca3af', fontFamily: 'monospace' }}>
                    {selectedEmp.employeeCode}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedEmp(null)}
                style={{ background: 'none', border: 'none', fontSize: 18, color: '#9ca3af', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Body: Có thanh cuộn độc lập */}
            <div style={{ padding: 20, overflowY: 'auto', flex: 1 }}>
              {/* Ảnh Chân dung Tỷ lệ 3:4 & Thông tin chung */}
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 20, background: '#f8fafc', padding: 16, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                <div style={{
                  width: 90,
                  height: 120,
                  borderRadius: 8,
                  overflow: 'hidden',
                  background: '#fff',
                  border: '2px solid #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {(isEditing ? editForm.imageUrl : selectedEmp.imageUrl) ? (
                    <img
                      src={isEditing ? editForm.imageUrl : selectedEmp.imageUrl}
                      alt="Avatar"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={(e) => { (e.target as HTMLElement).style.display = 'none' }}
                    />
                  ) : (
                    <span style={{ fontSize: 36, color: '#9ca3af' }}>👤</span>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 17, fontWeight: 700, color: '#0f172a' }}>{selectedEmp.fullName}</div>
                  <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 3 }}>{selectedEmp.jobTitle} · {selectedEmp.branchName}</div>
                  
                  {isEditing ? (
                    <div style={{ marginTop: 12 }}>
                      <label style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: '#fff',
                        border: '1px solid #00a884',
                        color: '#00a884',
                        padding: '5px 12px',
                        borderRadius: 6,
                        fontSize: 12,
                        cursor: 'pointer',
                        fontWeight: 600
                      }}>
                        <span>🔄</span> Thay đổi ảnh khác
                        <input
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={e => handleImageFileChange(e, true)}
                        />
                      </label>
                    </div>
                  ) : (
                    <div style={{ marginTop: 10 }}>
                      <span style={{
                        fontSize: 11.5, fontWeight: 600, padding: '3px 9px', borderRadius: 4,
                        background: selectedEmp.status === 'active' ? '#ecfdf5' : '#f1f5f9',
                        color: selectedEmp.status === 'active' ? '#047857' : '#64748b'
                      }}>
                        {selectedEmp.status === 'active' ? '● Đang làm việc' : '○ Đã nghỉ việc'}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Chế độ Xem (View Mode) */}
              {!isEditing ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, fontSize: 13 }}>
                  <div>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Số điện thoại</label>
                    <div style={{ fontWeight: 500, color: '#1e293b', marginTop: 2 }}>{selectedEmp.phoneNumber}</div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Giới tính & Ngày sinh</label>
                    <div style={{ fontWeight: 500, color: '#1e293b', marginTop: 2 }}>{selectedEmp.gender} · {selectedEmp.dob}</div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Mức lương theo giờ</label>
                    <div style={{ fontWeight: 600, color: '#00a884', marginTop: 2 }}>{selectedEmp.hourlyWage.toLocaleString('vi-VN')}₫/giờ</div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Mã PIN ca (POS)</label>
                    <div style={{ fontFamily: 'monospace', fontWeight: 600, color: '#1e293b', marginTop: 2 }}>{selectedEmp.pinCode}</div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Ngày vào làm</label>
                    <div style={{ color: '#475569', marginTop: 2 }}>{selectedEmp.startDate}</div>
                  </div>
                  <div>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Tích lũy công</label>
                    <div style={{ color: '#475569', marginTop: 2 }}>{selectedEmp.totalShifts} ca ({selectedEmp.totalHours} giờ)</div>
                  </div>
                  <div style={{ gridColumn: 'span 2' }}>
                    <label style={{ fontSize: 11, color: '#94a3b8', display: 'block', textTransform: 'uppercase' }}>Địa chỉ liên hệ</label>
                    <div style={{ color: '#334155', marginTop: 2 }}>{selectedEmp.address}</div>
                  </div>
                </div>
              ) : (
                /* Chế độ Sửa (Edit Mode) */
                <div style={{ display: 'grid', gap: 12 }}>
                  <div>
                    <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Họ và tên *</label>
                    <input
                      type="text"
                      value={editForm.fullName}
                      onChange={e => setEditForm({ ...editForm, fullName: e.target.value })}
                      style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Số điện thoại</label>
                      <input
                        type="text"
                        value={editForm.phoneNumber}
                        onChange={e => setEditForm({ ...editForm, phoneNumber: e.target.value })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Chức vụ</label>
                      <input
                        type="text"
                        value={editForm.jobTitle}
                        onChange={e => setEditForm({ ...editForm, jobTitle: e.target.value })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Lương theo giờ (₫)</label>
                      <input
                        type="number"
                        step="1000"
                        value={editForm.hourlyWage}
                        onChange={e => setEditForm({ ...editForm, hourlyWage: Number(e.target.value) })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Mã PIN ca (4-6 số)</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={editForm.pinCode}
                        onChange={e => setEditForm({ ...editForm, pinCode: e.target.value })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, fontFamily: 'monospace', outline: 'none' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Chi nhánh phân bổ</label>
                      <select
                        value={editForm.branchId ?? ''}
                        onChange={e => setEditForm({ ...editForm, branchId: e.target.value ? Number(e.target.value) : null })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', outline: 'none' }}
                      >
                        <option value="">Trụ sở chính (HQ)</option>
                        <option value="1">Kho Tổng Trung Tâm</option>
                        <option value="2">Cơ sở 1 – Q.1</option>
                        <option value="3">Cơ sở 2 – P.Nhuận</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Trạng thái</label>
                      <select
                        value={editForm.status}
                        onChange={e => setEditForm({ ...editForm, status: e.target.value as 'active' | 'inactive' })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', outline: 'none' }}
                      >
                        <option value="active">Đang làm việc</option>
                        <option value="inactive">Đã nghỉ việc</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: 12, color: '#64748b', display: 'block', marginBottom: 4 }}>Địa chỉ liên hệ</label>
                    <input
                      type="text"
                      value={editForm.address}
                      onChange={e => setEditForm({ ...editForm, address: e.target.value })}
                      style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 8, flexShrink: 0 }}>
              {!isEditing ? (
                <>
                  <button
                    onClick={() => setSelectedEmp(null)}
                    style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 14px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
                  >
                    Đóng
                  </button>
                  <button
                    onClick={() => setIsEditing(true)}
                    style={{ border: 'none', background: '#00a884', color: '#fff', padding: '6px 16px', borderRadius: 6, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                  >
                    Chỉnh sửa
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsEditing(false)}
                    style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 14px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
                  >
                    Hủy sửa
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    style={{ border: 'none', background: '#00a884', color: '#fff', padding: '6px 16px', borderRadius: 6, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
                  >
                    Lưu thay đổi
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL THÊM MỚI NHÂN SỰ — ĐÃ MỞ RỘNG & KHÔNG BỊ ẨN ĐỊA CHỈ
      ========================================================= */}
      {showAdd && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: 16
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 12,
            width: '100%',
            maxWidth: 580,
            maxHeight: '92vh',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 24px 64px rgba(0,0,0,0.2)',
            overflow: 'hidden'
          }}>
            {/* Header Modal */}
            <div style={{
              padding: '16px 24px',
              borderBottom: '1px solid #e5e7eb',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexShrink: 0
            }}>
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>Thêm nhân sự mới</h2>
                <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>Tạo mã nhân viên và cấu hình ảnh điểm danh Face ID</p>
              </div>
              <button
                onClick={() => setShowAdd(false)}
                style={{ background: 'none', border: 'none', fontSize: 20, color: '#9ca3af', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>
            
            {/* Body Modal: Có overflowY auto để cuộn mượt mà */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', flex: 1, display: 'grid', gap: 14 }}>
              
              {/* Khối Upload Chân dung Face ID 3:4 */}
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                <div style={{
                  width: 90,
                  height: 120,
                  borderRadius: 8,
                  background: '#fff',
                  border: '2px dashed #cbd5e1',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  flexShrink: 0,
                  position: 'relative'
                }}>
                  {addForm.imageUrl ? (
                    <img
                      src={addForm.imageUrl}
                      alt="Chân dung"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <div style={{ textAlign: 'center', padding: 4 }}>
                      <span style={{ fontSize: 28, display: 'block', marginBottom: 4 }}>📷</span>
                      <span style={{ fontSize: 10.5, color: '#94a3b8', lineHeight: 1.2, display: 'block' }}>Tỷ lệ 3:4</span>
                    </div>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <label style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', display: 'block', marginBottom: 3 }}>
                    Ảnh chân dung AI Face ID *
                  </label>
                  <p style={{ fontSize: 11.5, color: '#64748b', margin: '0 0 8px', lineHeight: 1.4 }}>
                    Chụp rõ mặt, góc thẳng, không đeo kính râm để máy POS điểm danh chính xác.
                  </p>

                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <label style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: '#fff',
                      border: '1px solid #00a884',
                      color: '#00a884',
                      padding: '6px 12px',
                      borderRadius: 6,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}>
                      <span>📁</span> Chọn ảnh từ máy
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={e => handleImageFileChange(e, false)}
                      />
                    </label>

                    {addForm.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setAddForm(prev => ({ ...prev, imageUrl: '' }))}
                        style={{
                          border: 'none',
                          background: 'none',
                          color: '#dc2626',
                          fontSize: 12,
                          cursor: 'pointer',
                          padding: '4px 8px'
                        }}
                      >
                        Xóa ảnh
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Họ tên */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Họ và tên nhân viên *</label>
                <input
                  type="text"
                  placeholder="VD: Nguyễn Văn An"
                  value={addForm.fullName}
                  onChange={e => setAddForm({ ...addForm, fullName: e.target.value })}
                  style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
                />
              </div>

              {/* Giới tính & Ngày sinh */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Giới tính</label>
                  <select
                    value={addForm.gender}
                    onChange={e => setAddForm({ ...addForm, gender: e.target.value as any })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none', background: '#fff' }}
                  >
                    <option value="Nam">Nam</option>
                    <option value="Nữ">Nữ</option>
                    <option value="Khác">Khác</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Ngày sinh</label>
                  <input
                    type="date"
                    value={addForm.dob}
                    onChange={e => setAddForm({ ...addForm, dob: e.target.value })}
                    style={{ width: '100%', padding: '6px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
                  />
                </div>
              </div>

              {/* SĐT & Chức vụ */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Số điện thoại liên hệ</label>
                  <input
                    type="text"
                    placeholder="09xxxxxxxx"
                    value={addForm.phoneNumber}
                    onChange={e => setAddForm({ ...addForm, phoneNumber: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Vị trí / Chức vụ</label>
                  <select
                    value={addForm.jobTitle}
                    onChange={e => setAddForm({ ...addForm, jobTitle: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none', background: '#fff' }}
                  >
                    <option value="Thu ngân chính">Thu ngân chính</option>
                    <option value="Barista pha chế">Barista pha chế</option>
                    <option value="Cửa hàng trưởng">Cửa hàng trưởng</option>
                    <option value="Thủ kho">Thủ kho</option>
                  </select>
                </div>
              </div>

              {/* Lương & PIN mở ca */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Mức lương giờ (₫)</label>
                  <input
                    type="number"
                    step="1000"
                    value={addForm.hourlyWage}
                    onChange={e => setAddForm({ ...addForm, hourlyWage: Number(e.target.value) })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Mã PIN ca (4 số)</label>
                  <input
                    type="password"
                    maxLength={6}
                    placeholder="••••"
                    value={addForm.pinCode}
                    onChange={e => setAddForm({ ...addForm, pinCode: e.target.value })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
                  />
                </div>
              </div>

              {/* Chi nhánh phân bổ */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Chi nhánh làm việc</label>
                <select
                  value={addForm.branchId}
                  onChange={e => setAddForm({ ...addForm, branchId: Number(e.target.value) })}
                  style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none', background: '#fff' }}
                >
                  <option value={1}>Kho Tổng Trung Tâm</option>
                  <option value={2}>Cơ sở 1 – Q.1</option>
                  <option value={3}>Cơ sở 2 – P.Nhuận</option>
                </select>
              </div>

              {/* Địa chỉ nơi ở */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Địa chỉ thường trú / Nơi ở hiện tại</label>
                <input
                  type="text"
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                  value={addForm.address}
                  onChange={e => setAddForm({ ...addForm, address: e.target.value })}
                  style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
                />
              </div>

            </div>

            {/* Footer Modal: Cố định bên dưới */}
            <div style={{
              padding: '14px 24px',
              borderTop: '1px solid #e5e7eb',
              display: 'flex',
              gap: 10,
              justifyContent: 'flex-end',
              background: '#fafbfc',
              flexShrink: 0
            }}>
              <button className="btn btn-secondary" onClick={() => setShowAdd(false)}>Hủy</button>
              <button className="btn btn-primary" onClick={handleCreate}>Lưu hồ sơ nhân sự</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}