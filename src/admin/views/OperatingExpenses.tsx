import { useEffect, useMemo, useState } from 'react'
import NumericInput from '../components/NumericInput'
import type { FormEvent } from 'react'
import { authStore } from '../lib/auth-store'
import {
  operatingExpense,
  type ExpenseApprovalStatus,
  type ExpenseCategory,
  type OperatingExpenseInput,
  type OperatingExpenseOptions,
  type OperatingExpenseRecord,
} from '../lib/api'

const categories: { value: ExpenseCategory; label: string }[] = [
  { value: 'RENT', label: 'Tiền thuê mặt bằng' },
  { value: 'ELECTRICITY', label: 'Tiền điện' },
  { value: 'WATER', label: 'Tiền nước' },
  { value: 'INTERNET', label: 'Internet' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'MAINTENANCE', label: 'Sửa chữa, bảo trì' },
  { value: 'lossWaste', label: 'Hao hụt, hủy' },
  { value: 'ownerWithdrawal', label: 'Chủ rút tiền' },
  { value: 'OTHER', label: 'Khác' },
]

type ExpenseForm = {
  branchId: string
  shiftId: string
  paidById: string
  expenseCategory: ExpenseCategory
  title: string
  expenseDate: string
  amount: string
  paymentMethod: 'CASH' | 'bankTransfer'
  isDeductedFromShiftTill: boolean
  note: string
}

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function money(value: number | string) {
  const amount = Number(value)
  return `${(Number.isFinite(amount) ? amount : 0).toLocaleString('vi-VN')}₫`
}

function formatDate(value: string) {
  return value.slice(0, 10)
}

function statusLabel(status: ExpenseApprovalStatus) {
  if (status === 'PENDING') return 'Chờ duyệt'
  if (status === 'APPROVED') return 'Đã duyệt'
  return 'Từ chối'
}

function statusColor(status: ExpenseApprovalStatus) {
  if (status === 'PENDING') return { color: '#92400e', background: '#fef3c7' }
  if (status === 'APPROVED') return { color: '#047857', background: '#d1fae5' }
  return { color: '#b91c1c', background: '#fee2e2' }
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box' as const,
  height: 38,
  border: '1px solid #cbd5e1',
  borderRadius: 8,
  padding: '0 10px',
  background: '#fff',
  color: '#1f2937',
  fontSize: 13,
}

const buttonStyle = {
  border: '1px solid #d1d5db',
  borderRadius: 8,
  background: '#fff',
  color: '#374151',
  cursor: 'pointer',
  fontSize: 12,
  fontWeight: 700,
  padding: '7px 10px',
}

export default function OperatingExpenses({
  branchId,
  managerMode = false,
  currentEmployeeId = authStore.getIdentity()?.employeeId ?? null,
}: {
  branchId?: number
  managerMode?: boolean
  currentEmployeeId?: number | null
}) {
  const [options, setOptions] = useState<OperatingExpenseOptions>({
    branches: [],
    employees: [],
    openShifts: [],
  })
  const [records, setRecords] = useState<OperatingExpenseRecord[]>([])
  const [filterBranch, setFilterBranch] = useState(branchId ? String(branchId) : 'all')
  const [filterStatus, setFilterStatus] = useState<ExpenseApprovalStatus | 'all'>('all')
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'all'>('all')
  const [filterPayment, setFilterPayment] = useState<'CASH' | 'bankTransfer' | 'all'>('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [search, setSearch] = useState('')
  const [includeDeleted, setIncludeDeleted] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<OperatingExpenseRecord | null>(null)
  const [form, setForm] = useState<ExpenseForm>({
    branchId: branchId ? String(branchId) : '',
    shiftId: '',
    paidById: '',
    expenseCategory: 'OTHER',
    title: '',
    expenseDate: today(),
    amount: '',
    paymentMethod: 'CASH',
    isDeductedFromShiftTill: true,
    note: '',
  })

  const selectedBranchId = managerMode
    ? branchId
    : filterBranch === 'all' ? undefined : Number(filterBranch)

  useEffect(() => {
    let active = true
    operatingExpense.findOptions()
      .then(result => {
        if (!active) return
        setOptions(result)
        if (managerMode && branchId) setFilterBranch(String(branchId))
        else if (branchId) setFilterBranch(String(branchId))
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu chọn chi phí.')
      })
    return () => { active = false }
  }, [branchId, managerMode])

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError('')
    operatingExpense.findAll({
      branchId: selectedBranchId,
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
      approvalStatus: filterStatus === 'all' ? undefined : filterStatus,
      expenseCategory: filterCategory === 'all' ? undefined : filterCategory,
      paymentMethod: filterPayment === 'all' ? undefined : filterPayment,
      includeDeleted: !managerMode && includeDeleted ? true : undefined,
    })
      .then(result => {
        if (active) setRecords(result)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được danh sách chi phí.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => { active = false }
  }, [
    selectedBranchId,
    fromDate,
    toDate,
    filterStatus,
    filterCategory,
    filterPayment,
    includeDeleted,
    managerMode,
    refreshKey,
  ])

  const visibleRecords = useMemo(() => {
    const term = search.trim().toLocaleLowerCase('vi')
    if (!term) return records
    return records.filter(record =>
      `${record.expenseCode} ${record.title} ${record.branchName} ${record.paidByName ?? ''} ${record.createdByName ?? ''}`
        .toLocaleLowerCase('vi')
        .includes(term),
    )
  }, [records, search])

  const approvedRecords = visibleRecords.filter(record =>
    record.approvalStatus === 'APPROVED' && !record.deletedAt,
  )
  const approvedTotal = approvedRecords.reduce((sum, record) => sum + Number(record.amount), 0)
  const cashTillTotal = approvedRecords.reduce((sum, record) =>
    sum + (record.paymentMethod === 'CASH' && record.isDeductedFromShiftTill ? Number(record.amount) : 0), 0)
  const pendingCount = visibleRecords.filter(record =>
    record.approvalStatus === 'PENDING' && !record.deletedAt,
  ).length

  const openForm = (record?: OperatingExpenseRecord) => {
    setError('')
    setNotice('')
    setEditing(record ?? null)
    const defaultBranch = record?.branchId
      ?? selectedBranchId
      ?? options.branches[0]?.branchId
    const branchEmployees = options.employees.filter(employee => employee.branchId === defaultBranch)
    const defaultPayer = record?.paidById
      ?? (branchEmployees.some(employee => employee.employeeId === currentEmployeeId) ? currentEmployeeId : null)
    setForm({
      branchId: defaultBranch ? String(defaultBranch) : '',
      shiftId: record?.shiftId ? String(record.shiftId) : '',
      paidById: defaultPayer ? String(defaultPayer) : '',
      expenseCategory: record?.expenseCategory ?? 'OTHER',
      title: record?.title ?? '',
      expenseDate: record ? formatDate(record.expenseDate) : today(),
      amount: record ? String(record.amount) : '',
      paymentMethod: record?.paymentMethod ?? 'CASH',
      isDeductedFromShiftTill: record?.isDeductedFromShiftTill ?? true,
      note: record?.note ?? '',
    })
    setShowForm(true)
  }

  const saveExpense = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const amount = Number(form.amount)
    const chosenBranchId = Number(form.branchId)
    if (!Number.isInteger(chosenBranchId) || chosenBranchId < 1) {
      setError('Vui lòng chọn chi nhánh.')
      return
    }
    if (!form.title.trim() || !Number.isFinite(amount) || amount <= 0) {
      setError('Nhập nội dung và số tiền hợp lệ.')
      return
    }
    if (
      form.paymentMethod === 'CASH'
      && form.isDeductedFromShiftTill
      && !form.shiftId
    ) {
      setError('Chi phí tiền mặt trừ két cần chọn ca đang mở.')
      return
    }

    const input: OperatingExpenseInput = {
      branchId: chosenBranchId,
      shiftId: form.shiftId ? Number(form.shiftId) : null,
      paidById: form.paidById ? Number(form.paidById) : null,
      expenseCategory: form.expenseCategory,
      title: form.title.trim(),
      expenseDate: form.expenseDate,
      amount,
      paymentMethod: form.paymentMethod,
      isDeductedFromShiftTill: form.isDeductedFromShiftTill,
      note: form.note.trim() || null,
    }

    setIsSaving(true)
    setError('')
    try {
      if (editing) await operatingExpense.update(editing.expenseId, input)
      else await operatingExpense.create(input)
      setShowForm(false)
      setNotice(managerMode
        ? 'Đã gửi chi phí để Admin duyệt.'
        : editing ? 'Đã cập nhật chi phí.' : 'Đã tạo chi phí và tự động duyệt.')
      setRefreshKey(value => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được chi phí.')
    } finally {
      setIsSaving(false)
    }
  }

  const performAction = async (
    record: OperatingExpenseRecord,
    action: 'approve' | 'reject' | 'remove' | 'restore',
  ) => {
    if (action === 'remove' && !window.confirm(`Xóa mềm chi phí ${record.expenseCode}?`)) return
    const rejectionReason = action === 'reject'
      ? window.prompt('Nhập lý do từ chối chi phí:')?.trim()
      : undefined
    if (action === 'reject' && !rejectionReason) return

    setError('')
    setNotice('')
    setIsSaving(true)
    try {
      if (action === 'approve') await operatingExpense.approve(record.expenseId)
      else if (action === 'reject' && rejectionReason) await operatingExpense.reject(record.expenseId, rejectionReason)
      else if (action === 'remove') await operatingExpense.remove(record.expenseId)
      else if (action === 'restore') await operatingExpense.restore(record.expenseId)
      setNotice(action === 'approve' ? 'Đã duyệt chi phí.'
        : action === 'reject' ? 'Đã từ chối chi phí.'
          : action === 'remove' ? 'Đã chuyển chi phí vào danh sách đã xóa.'
            : 'Đã khôi phục chi phí.')
      setRefreshKey(value => value + 1)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thực hiện được thao tác.')
    } finally {
      setIsSaving(false)
    }
  }

  const title = managerMode ? 'Đề nghị chi phí vận hành' : 'Quản lý chi phí vận hành'
  const selectedBranchEmployees = options.employees.filter(employee =>
    employee.branchId === Number(form.branchId),
  )
  const selectedBranchShifts = options.openShifts.filter(shift =>
    shift.branchId === Number(form.branchId),
  )

  return (
    <div style={{ padding: '20px 24px 32px', width: '100%', boxSizing: 'border-box', color: '#1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
          <h1 style={{ margin: 0, color: '#111827', fontSize: 22 }}>{title}</h1>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>
            {managerMode
              ? 'Chi phí chi nhánh sẽ ở trạng thái chờ Admin duyệt.'
              : 'Chi phí do Admin tạo được duyệt ngay; khoản chờ duyệt chưa ảnh hưởng đối soát két.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => openForm()}
          style={{ ...buttonStyle, border: 'none', background: '#059669', color: '#fff', padding: '10px 14px' }}
        >
          + Tạo chi phí
        </button>
      </div>

      {error && <div role="alert" style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>{error}</div>}
      {notice && <div role="status" style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: '#ecfdf5', color: '#047857', fontSize: 13 }}>{notice}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
        {[
          { label: 'Tổng chi phí đã duyệt', value: money(approvedTotal), color: '#0f766e' },
          { label: 'Đã trừ tiền mặt trong két', value: money(cashTillTotal), color: '#b45309' },
          { label: 'Đang chờ duyệt', value: String(pendingCount), color: '#7c3aed' },
        ].map(card => (
          <div key={card.label} style={{ border: '1px solid #e5e7eb', background: '#fff', borderRadius: 10, padding: '13px 15px' }}>
            <div style={{ color: '#64748b', fontSize: 12 }}>{card.label}</div>
            <div style={{ color: card.color, fontWeight: 800, fontSize: 20, marginTop: 4 }}>{card.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 10, padding: 12, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, marginBottom: 12 }}>
        {!managerMode && (
          <label style={{ minWidth: 180, flex: '1 1 180px', fontSize: 11, color: '#64748b' }}>
            Chi nhánh
            <select value={filterBranch} onChange={event => setFilterBranch(event.target.value)} style={{ ...inputStyle, marginTop: 4 }}>
              <option value="all">Tất cả chi nhánh</option>
              {options.branches.map(branch => <option key={branch.branchId} value={branch.branchId}>{branch.branchName}</option>)}
            </select>
          </label>
        )}
        <label style={{ minWidth: 130, flex: '1 1 130px', fontSize: 11, color: '#64748b' }}>
          Trạng thái
          <select value={filterStatus} onChange={event => setFilterStatus(event.target.value as ExpenseApprovalStatus | 'all')} style={{ ...inputStyle, marginTop: 4 }}>
            <option value="all">Tất cả</option>
            <option value="PENDING">Chờ duyệt</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="REJECTED">Từ chối</option>
          </select>
        </label>
        <label style={{ minWidth: 150, flex: '1 1 150px', fontSize: 11, color: '#64748b' }}>
          Loại chi phí
          <select value={filterCategory} onChange={event => setFilterCategory(event.target.value as ExpenseCategory | 'all')} style={{ ...inputStyle, marginTop: 4 }}>
            <option value="all">Tất cả loại</option>
            {categories.map(category => <option key={category.value} value={category.value}>{category.label}</option>)}
          </select>
        </label>
        <label style={{ minWidth: 125, flex: '1 1 125px', fontSize: 11, color: '#64748b' }}>
          Thanh toán
          <select value={filterPayment} onChange={event => setFilterPayment(event.target.value as typeof filterPayment)} style={{ ...inputStyle, marginTop: 4 }}>
            <option value="all">Tất cả</option>
            <option value="CASH">Tiền mặt</option>
            <option value="bankTransfer">Chuyển khoản</option>
          </select>
        </label>
        <label style={{ minWidth: 125, flex: '1 1 125px', fontSize: 11, color: '#64748b' }}>
          Từ ngày
          <input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
        </label>
        <label style={{ minWidth: 125, flex: '1 1 125px', fontSize: 11, color: '#64748b' }}>
          Đến ngày
          <input type="date" value={toDate} onChange={event => setToDate(event.target.value)} style={{ ...inputStyle, marginTop: 4 }} />
        </label>
        <label style={{ minWidth: 180, flex: '1 1 180px', fontSize: 11, color: '#64748b' }}>
          Tìm kiếm
          <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Mã, nội dung, nhân viên..." style={{ ...inputStyle, marginTop: 4 }} />
        </label>
        {!managerMode && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#475569', padding: '0 2px 10px' }}>
            <input type="checkbox" checked={includeDeleted} onChange={event => setIncludeDeleted(event.target.checked)} />
            Hiện đã xóa
          </label>
        )}
      </div>

      <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10 }}>
        <table style={{ width: '100%', minWidth: 1060, borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ textAlign: 'left', color: '#64748b', background: '#f8fafc' }}>
              {['Mã / Ngày', 'Chi nhánh / Nội dung', 'Loại', 'Người chi / Ca', 'Thanh toán', 'Số tiền', 'Trạng thái', 'Thao tác'].map(label => (
                <th key={label} style={{ padding: '11px 10px', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' }}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading && <tr><td colSpan={8} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Đang tải chi phí...</td></tr>}
            {!isLoading && visibleRecords.length === 0 && <tr><td colSpan={8} style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>Không có chi phí phù hợp bộ lọc.</td></tr>}
            {!isLoading && visibleRecords.map(record => {
              const canEdit = !record.deletedAt && (
                (!managerMode && record.approvalStatus !== 'REJECTED')
                || (record.approvalStatus === 'PENDING' && record.createdById === currentEmployeeId)
              )
              return (
                <tr key={record.expenseId} style={{ borderBottom: '1px solid #f1f5f9', opacity: record.deletedAt ? 0.6 : 1 }}>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                    <strong style={{ display: 'block', color: '#111827' }}>{record.expenseCode}</strong>
                    <span style={{ color: '#64748b' }}>{formatDate(record.expenseDate)}</span>
                  </td>
                  <td style={{ padding: '10px', minWidth: 210 }}>
                    <span style={{ display: 'block', color: '#64748b', marginBottom: 3 }}>{record.branchName}</span>
                    <strong style={{ color: '#1f2937' }}>{record.title}</strong>
                    {record.note && <span style={{ display: 'block', color: '#94a3b8', marginTop: 3 }}>{record.note}</span>}
                    {record.rejectionReason && <span style={{ display: 'block', color: '#b91c1c', marginTop: 3 }}>Lý do từ chối: {record.rejectionReason}</span>}
                    {record.deletedAt && <span style={{ display: 'block', color: '#b91c1c', marginTop: 3 }}>Đã xóa mềm</span>}
                  </td>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                    {categories.find(category => category.value === record.expenseCategory)?.label ?? record.expenseCategory}
                  </td>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                    <span style={{ display: 'block' }}>{record.paidByName || '—'}</span>
                    <span style={{ display: 'block', color: '#94a3b8' }}>Tạo bởi: {record.createdByName || '—'}</span>
                    <span style={{ color: '#64748b' }}>{record.shiftCode || 'Không gắn ca'}</span>
                  </td>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                    {record.paymentMethod === 'CASH' ? 'Tiền mặt' : 'Chuyển khoản'}
                    {record.paymentMethod === 'CASH' && record.isDeductedFromShiftTill && <span style={{ display: 'block', color: '#b45309' }}>Trừ két</span>}
                  </td>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap', fontWeight: 700 }}>{money(record.amount)}</td>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                    <span style={{ ...statusColor(record.approvalStatus), display: 'inline-block', borderRadius: 999, padding: '4px 8px', fontWeight: 700 }}>
                      {statusLabel(record.approvalStatus)}
                    </span>
                    {record.reviewedByName && <span style={{ display: 'block', color: '#64748b', marginTop: 4 }}>{record.reviewedByName}</span>}
                  </td>
                  <td style={{ padding: '10px', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {!record.deletedAt && !managerMode && record.approvalStatus === 'PENDING' && (
                        <>
                          <button type="button" disabled={isSaving} onClick={() => void performAction(record, 'approve')} style={{ ...buttonStyle, color: '#047857' }}>Duyệt</button>
                          <button type="button" disabled={isSaving} onClick={() => void performAction(record, 'reject')} style={{ ...buttonStyle, color: '#b91c1c' }}>Từ chối</button>
                        </>
                      )}
                      {canEdit && <button type="button" onClick={() => openForm(record)} style={buttonStyle}>Sửa</button>}
                      {canEdit && <button type="button" disabled={isSaving} onClick={() => void performAction(record, 'remove')} style={{ ...buttonStyle, color: '#b91c1c' }}>Xóa</button>}
                      {record.deletedAt && !managerMode && <button type="button" disabled={isSaving} onClick={() => void performAction(record, 'restore')} style={{ ...buttonStyle, color: '#047857' }}>Khôi phục</button>}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div role="presentation" onMouseDown={event => {
          if (event.target === event.currentTarget && !isSaving) setShowForm(false)
        }} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15, 23, 42, 0.5)' }}>
          <form onSubmit={event => void saveExpense(event)} style={{ width: 'min(720px, 100%)', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box', background: '#fff', borderRadius: 14, padding: 20, boxShadow: '0 20px 60px rgba(15,23,42,.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18, color: '#111827' }}>{editing ? 'Cập nhật chi phí' : 'Tạo chi phí vận hành'}</h2>
              <button type="button" onClick={() => setShowForm(false)} style={{ ...buttonStyle, fontSize: 16 }}>×</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12 }}>
              {!managerMode && (
                <label style={{ fontSize: 12, color: '#475569' }}>
                  Chi nhánh *
                  <select required disabled={Boolean(editing)} value={form.branchId} onChange={event => setForm({ ...form, branchId: event.target.value, shiftId: '', paidById: '' })} style={{ ...inputStyle, marginTop: 5 }}>
                    <option value="">Chọn chi nhánh</option>
                    {options.branches.map(branch => <option key={branch.branchId} value={branch.branchId}>{branch.branchName}</option>)}
                  </select>
                </label>
              )}
              <label style={{ fontSize: 12, color: '#475569' }}>
                Loại chi phí *
                <select value={form.expenseCategory} onChange={event => setForm({ ...form, expenseCategory: event.target.value as ExpenseCategory })} style={{ ...inputStyle, marginTop: 5 }}>
                  {categories.map(category => <option key={category.value} value={category.value}>{category.label}</option>)}
                </select>
              </label>
              <label style={{ fontSize: 12, color: '#475569' }}>
                Ngày chi *
                <input required type="date" value={form.expenseDate} onChange={event => setForm({ ...form, expenseDate: event.target.value })} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 12, color: '#475569' }}>
                Số tiền *
                <NumericInput required min="100000" value={form.amount} onChange={event => setForm({ ...form, amount: event.target.value })} style={{ ...inputStyle, marginTop: 5 }} />
              </label>
              <label style={{ fontSize: 12, color: '#475569' }}>
                Hình thức thanh toán *
                <select value={form.paymentMethod} onChange={event => setForm({
                  ...form,
                  paymentMethod: event.target.value as ExpenseForm['paymentMethod'],
                  isDeductedFromShiftTill: event.target.value === 'CASH' ? form.isDeductedFromShiftTill : false,
                  shiftId: event.target.value === 'CASH' ? form.shiftId : '',
                })} style={{ ...inputStyle, marginTop: 5 }}>
                  <option value="CASH">Tiền mặt</option>
                  <option value="bankTransfer">Chuyển khoản</option>
                </select>
              </label>
              <label style={{ fontSize: 12, color: '#475569' }}>
                Người thanh toán
                <select value={form.paidById} onChange={event => setForm({ ...form, paidById: event.target.value })} style={{ ...inputStyle, marginTop: 5 }}>
                  <option value="">Người tạo / không chọn</option>
                  {selectedBranchEmployees.map(employee => (
                    <option key={employee.employeeId} value={employee.employeeId}>{employee.fullName}</option>
                  ))}
                </select>
              </label>
              <label style={{ fontSize: 12, color: '#475569', gridColumn: '1 / -1' }}>
                Nội dung *
                <input required maxLength={255} value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} style={{ ...inputStyle, marginTop: 5 }} placeholder="Ví dụ: Mua đá viên bổ sung" />
              </label>
              {form.paymentMethod === 'CASH' && (
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#475569' }}>
                  <input type="checkbox" checked={form.isDeductedFromShiftTill} onChange={event => setForm({ ...form, isDeductedFromShiftTill: event.target.checked, shiftId: event.target.checked ? form.shiftId : '' })} />
                  Khoản này đã trừ trực tiếp từ két ca
                </label>
              )}
              {form.paymentMethod === 'CASH' && form.isDeductedFromShiftTill && (
                <label style={{ fontSize: 12, color: '#475569' }}>
                  Ca đang mở *
                  <select required value={form.shiftId} onChange={event => setForm({ ...form, shiftId: event.target.value })} style={{ ...inputStyle, marginTop: 5 }}>
                    <option value="">Chọn ca</option>
                    {selectedBranchShifts.map(shift => <option key={shift.shiftId} value={shift.shiftId}>{shift.shiftCode} · {shift.employeeName ?? 'Nhân viên'}</option>)}
                  </select>
                  {selectedBranchShifts.length === 0 && <span style={{ display: 'block', color: '#b91c1c', marginTop: 4 }}>Không có ca đang mở để ghi nhận khoản trừ két.</span>}
                </label>
              )}
              <label style={{ fontSize: 12, color: '#475569', gridColumn: '1 / -1' }}>
                Ghi chú
                <textarea value={form.note} onChange={event => setForm({ ...form, note: event.target.value })} rows={3} style={{ ...inputStyle, height: 'auto', padding: 9, marginTop: 5, resize: 'vertical' }} />
              </label>
            </div>
            {error && <div role="alert" style={{ marginTop: 12, color: '#b91c1c', fontSize: 12 }}>{error}</div>}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button type="button" disabled={isSaving} onClick={() => setShowForm(false)} style={buttonStyle}>Hủy</button>
              <button type="submit" disabled={isSaving} style={{ ...buttonStyle, border: 'none', background: '#059669', color: '#fff', padding: '9px 14px' }}>
                {isSaving ? 'Đang lưu...' : managerMode ? 'Gửi Admin duyệt' : 'Lưu & duyệt'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
