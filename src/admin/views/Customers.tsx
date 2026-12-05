import { useEffect, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { customer, membershipTier } from '../lib/api'
import { ApiError } from '../lib/api/client'
import type { CustomerRecord } from '../lib/api/customer'
import type { MembershipTier } from '../lib/api/membershipTier'

type CustomerForm = {
  name: string
  phone: string
  gender: CustomerRecord['gender']
  tierId: string
}

type TierForm = {
  tierCode: string
  tierName: string
  discountPercentage: string
  minSpendingRequired: string
}

type CustomerValidationErrors = Partial<Record<'name' | 'phone', string>>
type TierValidationErrors = Partial<Record<'tierCode' | 'tierName' | 'discountPercentage' | 'minSpendingRequired', string>>

function validateCustomerName(value: string) {
  return value.trim() ? '' : 'Vui lòng nhập họ và tên khách hàng.'
}

function validateCustomerPhone(value: string) {
  return /^0[35789]\d{8}$/.test(value.trim())
    ? ''
    : 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng đầu số hợp lệ.'
}

function validateTierCode(value: string, tiers: MembershipTier[], editingTierCode: string | null) {
  const code = value.trim().toUpperCase()
  if (!editingTierCode && !code) return 'Vui lòng nhập mã hạng.'
  if (!editingTierCode && tiers.some(tier => tier.tierCode.toUpperCase() === code)) {
    return 'Mã hạng thành viên đã tồn tại.'
  }
  return ''
}

function validateTierName(value: string) {
  return value.trim().length >= 2 ? '' : 'Tên hạng phải có ít nhất 2 ký tự.'
}

function validateTierDiscount(value: string) {
  const discount = Number(value)
  return value.trim() && Number.isInteger(discount) && discount >= 0 && discount <= 100
    ? ''
    : 'Chiết khấu phải là số nguyên từ 0 đến 100%.'
}

function validateTierSpending(value: string) {
  const spending = Number(value)
  return value.trim() && Number.isFinite(spending) && spending >= 0
    ? ''
    : 'Mức chi tiêu tối thiểu phải là số lớn hơn hoặc bằng 0.'
}

function fmt(n: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(n)
}

export default function Customers() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [tiers, setTiers] = useState<MembershipTier[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [tierError, setTierError] = useState('')
  const [customerFormError, setCustomerFormError] = useState('')
  const [tierFormError, setTierFormError] = useState('')
  const [customerValidationErrors, setCustomerValidationErrors] = useState<CustomerValidationErrors>({})
  const [tierValidationErrors, setTierValidationErrors] = useState<TierValidationErrors>({})
  const [loading, setLoading] = useState(true)
  const [tiersLoading, setTiersLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingPhone, setEditingPhone] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [form, setForm] = useState<CustomerForm>({ name: '', phone: '', gender: null, tierId: '' })
  const [activeTab, setActiveTab] = useState<'customers' | 'tiers'>('customers')
  const [editingTierCode, setEditingTierCode] = useState<string | null>(null)
  const [isTierFormOpen, setIsTierFormOpen] = useState(false)
  const [tierReloadKey, setTierReloadKey] = useState(0)
  const [tierForm, setTierForm] = useState<TierForm>({
    tierCode: '',
    tierName: '',
    discountPercentage: '0',
    minSpendingRequired: '0',
  })

  useEffect(() => {
    let active = true
    setLoading(true)
    customer.findAll({ search, limit: 100 })
      .then(result => {
        if (active) {
          setCustomers(result.data)
          setError('')
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được danh sách khách hàng.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [search])

  useEffect(() => {
    let active = true
    setTiersLoading(true)
    membershipTier.findAll()
      .then(records => {
        if (active) {
          setTiers(records)
          setTierError('')
        }
      })
      .catch(reason => {
        if (active) setTierError(reason instanceof Error ? reason.message : 'Không tải được hạng thành viên.')
      })
      .finally(() => {
        if (active) setTiersLoading(false)
      })
    return () => { active = false }
  }, [tierReloadKey])

  const openCreate = () => {
    setEditingPhone(null)
    setForm({ name: '', phone: '', gender: null, tierId: '' })
    setCustomerFormError('')
    setCustomerValidationErrors({})
    setIsFormOpen(true)
  }

  const openEdit = (record: CustomerRecord) => {
    setEditingPhone(record.phone)
    setForm({
      name: record.name,
      phone: record.phone,
      gender: record.gender,
      tierId: record.tierId === null ? '' : String(record.tierId),
    })
    setCustomerFormError('')
    setCustomerValidationErrors({})
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setEditingPhone(null)
    setCustomerFormError('')
    setCustomerValidationErrors({})
    setIsFormOpen(false)
  }

  const saveCustomer = async () => {
    const validationErrors: CustomerValidationErrors = {}
    const nameError = validateCustomerName(form.name)
    const phoneError = validateCustomerPhone(form.phone)
    if (nameError) validationErrors.name = nameError
    if (phoneError) validationErrors.phone = phoneError
    setCustomerValidationErrors(validationErrors)
    setCustomerFormError('')
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setSaving(true)
    try {
      const input = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        tierId: form.tierId ? Number(form.tierId) : null,
      }
      const saved = editingPhone
        ? await customer.updateByPhone(editingPhone, { name: input.name, gender: input.gender, tierId: input.tierId })
        : await customer.create(input)
      setCustomers(previous => editingPhone
        ? previous.map(record => record.phone === editingPhone ? saved : record)
        : [saved, ...previous])
      closeForm()
    } catch (reason) {
      setCustomerFormError(reason instanceof Error ? reason.message : 'Không lưu được khách hàng.')
    } finally {
      setSaving(false)
    }
  }

  const deleteCustomer = async (record: CustomerRecord) => {
    if (!window.confirm(`Xóa khách hàng ${record.name || record.phone}?`)) return
    setError('')
    try {
      await customer.deleteByPhone(record.phone)
      setCustomers(previous => previous.filter(item => item.id !== record.id))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không xóa được khách hàng.')
    }
  }

  const openCreateTier = () => {
    setEditingTierCode(null)
    setTierForm({ tierCode: '', tierName: '', discountPercentage: '0', minSpendingRequired: '0' })
    setTierFormError('')
    setTierValidationErrors({})
    setIsTierFormOpen(true)
  }

  const openEditTier = (record: MembershipTier) => {
    setEditingTierCode(record.tierCode)
    setTierForm({
      tierCode: record.tierCode,
      tierName: record.tierName,
      discountPercentage: String(record.discountPercentage),
      minSpendingRequired: String(record.minSpendingRequired),
    })
    setTierFormError('')
    setTierValidationErrors({})
    setIsTierFormOpen(true)
  }

  const closeTierForm = () => {
    setEditingTierCode(null)
    setTierFormError('')
    setTierValidationErrors({})
    setIsTierFormOpen(false)
  }

  const saveTier = async () => {
    const tierCode = tierForm.tierCode.trim().toUpperCase()
    const tierName = tierForm.tierName.trim()
    const discountPercentage = Number(tierForm.discountPercentage)
    const minSpendingRequired = Number(tierForm.minSpendingRequired)

    const validationErrors: TierValidationErrors = {}
    const tierCodeError = validateTierCode(tierForm.tierCode, tiers, editingTierCode)
    const tierNameError = validateTierName(tierName)
    const discountError = validateTierDiscount(tierForm.discountPercentage)
    const spendingError = validateTierSpending(tierForm.minSpendingRequired)
    if (tierCodeError) validationErrors.tierCode = tierCodeError
    if (tierNameError) validationErrors.tierName = tierNameError
    if (discountError) validationErrors.discountPercentage = discountError
    if (spendingError) validationErrors.minSpendingRequired = spendingError
    setTierValidationErrors(validationErrors)
    setTierFormError('')
    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setSaving(true)
    try {
      const saved = editingTierCode
        ? await membershipTier.update(editingTierCode, {
          name: tierName,
          discountPercentage,
          minSpendingRequired,
        })
        : await membershipTier.create({
          tierCode,
          name: tierName,
          discountPercentage,
          minSpendingRequired,
        })
      setTiers(previous => editingTierCode
        ? previous.map(tier => tier.tierCode === editingTierCode ? saved : tier)
        : [...previous, saved].sort((a, b) => a.tierId - b.tierId))
      closeTierForm()
    } catch (reason) {
      if (!editingTierCode && reason instanceof ApiError && reason.status === 409) {
        setTierValidationErrors(previous => ({ ...previous, tierCode: reason.message }))
      } else {
        setTierFormError(reason instanceof Error ? reason.message : 'Không lưu được hạng thành viên.')
      }
    } finally {
      setSaving(false)
    }
  }

  const deleteTier = async (record: MembershipTier) => {
    if (!window.confirm(`Ngừng sử dụng hạng ${record.tierName}? Khách hàng đang gắn hạng này sẽ không bị thay đổi.`)) return
    setTierError('')
    try {
      await membershipTier.delete(record.tierCode)
      setTiers(previous => previous.filter(tier => tier.tierId !== record.tierId))
    } catch (reason) {
      setTierError(reason instanceof Error ? reason.message : 'Không ngừng được hạng thành viên.')
    }
  }

  const totalSpentAll = customers.reduce((acc, curr) => acc + (curr.totalSpent || 0), 0)

  return (
    <div style={{ padding: 'clamp(16px, 2.5vw, 32px)', width: '100%', boxSizing: 'border-box', fontFamily: 'system-ui, -apple-system, sans-serif', color: '#1e293b' }}>

      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: '#0f172a', margin: 0 }}>
            Quản lý Khách hàng & Phân hạng
          </h1>
          <p style={{ fontSize: 14, color: '#64748b', margin: '4px 0 0' }}>
            Theo dõi thông tin tích lũy chi tiêu và chính sách ưu đãi thành viên
          </p>
        </div>

        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          {activeTab === 'customers' ? (
            <>
              <div style={{ position: 'relative' }}>
                <input
                  type="search"
                  placeholder="Tìm tên, số điện thoại..."
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  style={{
                    width: 240,
                    padding: '9px 12px 9px 36px',
                    borderRadius: 8,
                    border: '1px solid #cbd5e1',
                    fontSize: 14,
                    outline: 'none',
                    backgroundColor: '#fff',
                  }}
                />
                <svg style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 18, height: 18, stroke: '#94a3b8', fill: 'none' }} viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"></circle>
                  <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                </svg>
              </div>
              <button
                onClick={openCreate}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  border: 0,
                  borderRadius: 8,
                  padding: '9px 16px',
                  background: '#0d9488',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: 14,
                  cursor: 'pointer',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                }}
              >
                <span>+</span> Thêm khách hàng
              </button>
            </>
          ) : (
            <button
              onClick={openCreateTier}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                border: 0,
                borderRadius: 8,
                padding: '9px 16px',
                background: '#0d9488',
                color: '#fff',
                fontWeight: 600,
                fontSize: 14,
                cursor: 'pointer',
                boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
              }}
            >
              <span>+</span> Thêm hạng mới
            </button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>Tổng khách hàng</span>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{customers.length}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>Tổng doanh thu tích lũy</span>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0d9488', marginTop: 4 }}>{fmt(totalSpentAll)}</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <span style={{ fontSize: 13, color: '#64748b', fontWeight: 500 }}>Số hạng thành viên</span>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{tiers.length}</div>
        </div>
      </div>

      {/* Tabs Header */}
      <div style={{ borderBottom: '1px solid #e2e8f0', marginBottom: 20, display: 'flex', gap: 24 }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'customers'}
          onClick={() => setActiveTab('customers')}
          style={{
            padding: '10px 4px',
            border: 0,
            borderBottom: `2px solid ${activeTab === 'customers' ? '#0d9488' : 'transparent'}`,
            background: 'transparent',
            color: activeTab === 'customers' ? '#0d9488' : '#64748b',
            fontWeight: activeTab === 'customers' ? 600 : 500,
            fontSize: 15,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          Danh sách khách hàng ({customers.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tiers'}
          onClick={() => setActiveTab('tiers')}
          style={{
            padding: '10px 4px',
            border: 0,
            borderBottom: `2px solid ${activeTab === 'tiers' ? '#0d9488' : 'transparent'}`,
            background: 'transparent',
            color: activeTab === 'tiers' ? '#0d9488' : '#64748b',
            fontWeight: activeTab === 'tiers' ? 600 : 500,
            fontSize: 15,
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          Cấu hình hạng ({tiers.length})
        </button>
      </div>

      {/* Error Messages */}
      {error && (
        <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#dc2626', fontSize: 14, marginBottom: 16 }}>
          {error}
        </div>
      )}
      {tierError && (
        <div style={{ padding: '12px 16px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, color: '#dc2626', fontSize: 14, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{tierError}</span>
          {tiers.length === 0 && !tiersLoading && (
            <button type="button" onClick={() => setTierReloadKey(v => v + 1)} style={{ background: '#dc2626', color: '#fff', border: 0, borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer' }}>
              Thử lại
            </button>
          )}
        </div>
      )}

      {/* Data Tables */}
      <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
        {activeTab === 'customers' ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Khách hàng</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Số điện thoại</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center' }}>Số đơn</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Tổng chi tiêu</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Trung bình/đơn</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Lần cuối ghé</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Phân hạng</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody style={{ background: '#fff' }}>
                {customers.map(c => {
                  const currentTier = tiers.find(tier => tier.tierId === c.tierId)
                  return (
                    <tr key={c.id} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.15s ease' }}>
                      <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0f172a' }}>{c.name}</td>
                      <td style={{ padding: '14px 16px', fontFamily: 'monospace', color: '#334155' }}>{c.phone}</td>
                      <td style={{ padding: '14px 16px', textAlign: 'center', fontWeight: 500 }}>{c.orders}</td>
                      <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>{fmt(c.totalSpent)}</td>
                      <td style={{ padding: '14px 16px', textAlign: 'right', color: '#64748b' }}>
                        {fmt(c.orders ? Math.round(c.totalSpent / c.orders) : 0)}
                      </td>
                      <td style={{ padding: '14px 16px', color: '#64748b', fontSize: 13 }}>{c.lastVisit}</td>
                      <td style={{ padding: '14px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '2px 10px',
                          borderRadius: 9999,
                          fontSize: 12,
                          fontWeight: 600,
                          backgroundColor: c.tierId !== null ? '#ccfbf1' : '#f1f5f9',
                          color: c.tierId !== null ? '#0f766e' : '#64748b',
                        }}>
                          {currentTier?.tierName ?? (c.tierId === null ? 'Chưa xếp hạng' : 'Hạng ngưng dùng')}
                        </span>
                      </td>
                      <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          onClick={() => openEdit(c)}
                          style={{ border: 0, background: 'transparent', color: '#2563eb', fontWeight: 500, cursor: 'pointer', marginRight: 12, fontSize: 13 }}
                        >
                          Sửa
                        </button>
                        <button
                          onClick={() => void deleteCustomer(c)}
                          style={{ border: 0, background: 'transparent', color: '#ef4444', fontWeight: 500, cursor: 'pointer', fontSize: 13 }}
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  )
                })}
                {loading && (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                      Đang tải danh sách khách hàng...
                    </td>
                  </tr>
                )}
                {!loading && customers.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                      Không tìm thấy khách hàng nào.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: 14 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: 13, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Mã hạng</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600 }}>Tên hạng thành viên</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'center' }}>Mức chiết khấu</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Chi tiêu tối thiểu</th>
                  <th style={{ padding: '12px 16px', fontWeight: 600, textAlign: 'right' }}>Thao tác</th>
                </tr>
              </thead>
              <tbody style={{ background: '#fff' }}>
                {tiers.map(tier => (
                  <tr key={tier.tierId} style={{ borderBottom: '1px solid #f1f5f9', transition: 'background-color 0.15s ease' }}>
                    <td style={{ padding: '14px 16px', fontFamily: 'monospace', fontWeight: 600, color: '#334155' }}>
                      <span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: 4 }}>{tier.tierCode}</span>
                    </td>
                    <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0f172a' }}>{tier.tierName}</td>
                    <td style={{ padding: '14px 16px', textAlign: 'center' }}>
                      <span style={{ fontWeight: 600, color: '#0d9488', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 8px', borderRadius: 6 }}>
                        {Number(tier.discountPercentage)}%
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', fontWeight: 600, color: '#0f172a' }}>
                      {fmt(Number(tier.minSpendingRequired))}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={() => openEditTier(tier)}
                        style={{ border: 0, background: 'transparent', color: '#2563eb', fontWeight: 500, cursor: 'pointer', marginRight: 12, fontSize: 13 }}
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteTier(tier)}
                        style={{ border: 0, background: 'transparent', color: '#ef4444', fontWeight: 500, cursor: 'pointer', fontSize: 13 }}
                      >
                        Ngừng dùng
                      </button>
                    </td>
                  </tr>
                ))}
                {tiersLoading && (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                      Đang tải cấu hình hạng...
                    </td>
                  </tr>
                )}
                {!tiersLoading && tiers.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
                      Chưa có hạng thành viên nào được thiết lập.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Modal */}
      {isFormOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', padding: 16 }}>
          <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 16, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                {editingPhone ? 'Cập nhật thông tin khách hàng' : 'Thêm khách hàng mới'}
              </h2>
            </div>
            <div style={{ padding: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Họ và tên *</label>
                <input
                  value={form.name}
                  onChange={event => {
                    const name = event.target.value
                    setForm(previous => ({ ...previous, name }))
                    setCustomerValidationErrors(previous => ({ ...previous, name: validateCustomerName(name) || undefined }))
                    setCustomerFormError('')
                  }}
                  placeholder="Nhập họ và tên..."
                  aria-invalid={Boolean(customerValidationErrors.name)}
                  aria-describedby={customerValidationErrors.name ? 'customer-name-error' : undefined}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${customerValidationErrors.name ? '#ef4444' : '#cbd5e1'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
                {customerValidationErrors.name && <p id="customer-name-error" role="alert" style={{ margin: '5px 0 0', color: '#dc2626', fontSize: 12 }}>{customerValidationErrors.name}</p>}
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Số điện thoại *</label>
                <input
                  value={form.phone}
                  disabled={editingPhone !== null}
                  onChange={event => {
                    const phone = event.target.value
                    setForm(previous => ({ ...previous, phone }))
                    setCustomerValidationErrors(previous => ({ ...previous, phone: validateCustomerPhone(phone) || undefined }))
                    setCustomerFormError('')
                  }}
                  placeholder="Ví dụ: 0912345678"
                  aria-invalid={Boolean(customerValidationErrors.phone)}
                  aria-describedby={customerValidationErrors.phone ? 'customer-phone-error' : undefined}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${customerValidationErrors.phone ? '#ef4444' : '#cbd5e1'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box', backgroundColor: editingPhone ? '#f8fafc' : '#fff' }}
                />
                {customerValidationErrors.phone && <p id="customer-phone-error" role="alert" style={{ margin: '5px 0 0', color: '#dc2626', fontSize: 12 }}>{customerValidationErrors.phone}</p>}
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Giới tính</label>
                <select
                  value={form.gender ?? ''}
                  onChange={event => setForm(previous => ({ ...previous, gender: event.target.value ? event.target.value as CustomerRecord['gender'] : null }))}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14, outline: 'none', boxSizing: 'border-box', backgroundColor: '#fff' }}
                >
                  <option value="">Chưa cập nhật</option>
                  <option value="male">Nam</option>
                  <option value="female">Nữ</option>
                  <option value="other">Khác</option>
                </select>
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Hạng thành viên</label>
                <select
                  value={form.tierId}
                  onChange={event => setForm(previous => ({ ...previous, tierId: event.target.value }))}
                  disabled={tiersLoading || Boolean(tierError)}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', fontSize: 14, outline: 'none', boxSizing: 'border-box', backgroundColor: '#fff' }}
                >
                  <option value="">Chưa xếp hạng</option>
                  {tiers.map(tier => (
                    <option key={tier.tierId} value={tier.tierId}>
                      {tier.tierName} (Giảm {Number(tier.discountPercentage)}%)
                    </option>
                  ))}
                </select>
              </div>

              {customerFormError && <p role="alert" style={{ margin: '0 0 16px', color: '#dc2626', fontSize: 13 }}>{customerFormError}</p>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button
                  onClick={closeForm}
                  style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: '9px 16px', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer', fontSize: 14 }}
                >
                  Hủy
                </button>
                <button
                  disabled={saving}
                  onClick={() => void saveCustomer()}
                  style={{ border: 0, borderRadius: 8, padding: '9px 16px', background: '#0d9488', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: 14, opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? 'Đang lưu...' : 'Lưu khách hàng'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Membership Tier Modal */}
      {isTierFormOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15, 23, 42, 0.5)', backdropFilter: 'blur(4px)', padding: 16 }}>
          <div style={{ width: '100%', maxWidth: 440, background: '#fff', borderRadius: 16, boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #f1f5f9' }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#0f172a' }}>
                {editingTierCode ? 'Cập nhật hạng thành viên' : 'Thêm hạng thành viên mới'}
              </h2>
            </div>
            <div style={{ padding: 24 }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Mã hạng *</label>
                <input
                  value={tierForm.tierCode}
                  disabled={editingTierCode !== null}
                  onChange={event => {
                    const tierCode = event.target.value
                    setTierForm(previous => ({ ...previous, tierCode }))
                    setTierValidationErrors(previous => ({
                      ...previous,
                      tierCode: validateTierCode(tierCode, tiers, editingTierCode) || undefined,
                    }))
                    setTierFormError('')
                  }}
                  maxLength={50}
                  placeholder="Ví dụ: VIP, PLATINUM..."
                  aria-invalid={Boolean(tierValidationErrors.tierCode)}
                  aria-describedby={tierValidationErrors.tierCode ? 'tier-code-error' : undefined}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${tierValidationErrors.tierCode ? '#ef4444' : '#cbd5e1'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box', backgroundColor: editingTierCode ? '#f8fafc' : '#fff' }}
                />
                {tierValidationErrors.tierCode && <p id="tier-code-error" role="alert" style={{ margin: '5px 0 0', color: '#dc2626', fontSize: 12 }}>{tierValidationErrors.tierCode}</p>}
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Tên hạng *</label>
                <input
                  value={tierForm.tierName}
                  onChange={event => {
                    const tierName = event.target.value
                    setTierForm(previous => ({ ...previous, tierName }))
                    setTierValidationErrors(previous => ({ ...previous, tierName: validateTierName(tierName) || undefined }))
                    setTierFormError('')
                  }}
                  maxLength={100}
                  placeholder="Ví dụ: Thành viên Thân Thiết"
                  aria-invalid={Boolean(tierValidationErrors.tierName)}
                  aria-describedby={tierValidationErrors.tierName ? 'tier-name-error' : undefined}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${tierValidationErrors.tierName ? '#ef4444' : '#cbd5e1'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
                {tierValidationErrors.tierName && <p id="tier-name-error" role="alert" style={{ margin: '5px 0 0', color: '#dc2626', fontSize: 12 }}>{tierValidationErrors.tierName}</p>}
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Chiết khấu (%) *</label>
                <NumericInput
                  min="0"
                  max="100"
                  value={tierForm.discountPercentage}
                  onChange={event => {
                    const discountPercentage = event.target.value
                    setTierForm(previous => ({ ...previous, discountPercentage }))
                    setTierValidationErrors(previous => ({
                      ...previous,
                      discountPercentage: validateTierDiscount(discountPercentage) || undefined,
                    }))
                    setTierFormError('')
                  }}
                  aria-invalid={Boolean(tierValidationErrors.discountPercentage)}
                  aria-describedby={tierValidationErrors.discountPercentage ? 'tier-discount-error' : undefined}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${tierValidationErrors.discountPercentage ? '#ef4444' : '#cbd5e1'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
                {tierValidationErrors.discountPercentage && <p id="tier-discount-error" role="alert" style={{ margin: '5px 0 0', color: '#dc2626', fontSize: 12 }}>{tierValidationErrors.discountPercentage}</p>}
              </div>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Chi tiêu tối thiểu (VNĐ) *</label>
                <NumericInput
                  min="0"
                  value={tierForm.minSpendingRequired}
                  onChange={event => {
                    const minSpendingRequired = event.target.value
                    setTierForm(previous => ({ ...previous, minSpendingRequired }))
                    setTierValidationErrors(previous => ({
                      ...previous,
                      minSpendingRequired: validateTierSpending(minSpendingRequired) || undefined,
                    }))
                    setTierFormError('')
                  }}
                  aria-invalid={Boolean(tierValidationErrors.minSpendingRequired)}
                  aria-describedby={tierValidationErrors.minSpendingRequired ? 'tier-spending-error' : undefined}
                  style={{ width: '100%', padding: '10px 12px', borderRadius: 8, border: `1px solid ${tierValidationErrors.minSpendingRequired ? '#ef4444' : '#cbd5e1'}`, fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
                />
                {tierValidationErrors.minSpendingRequired && <p id="tier-spending-error" role="alert" style={{ margin: '5px 0 0', color: '#dc2626', fontSize: 12 }}>{tierValidationErrors.minSpendingRequired}</p>}
              </div>

              {tierFormError && <p role="alert" style={{ margin: '0 0 16px', color: '#dc2626', fontSize: 13 }}>{tierFormError}</p>}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
                <button
                  type="button"
                  onClick={closeTierForm}
                  style={{ border: '1px solid #cbd5e1', borderRadius: 8, padding: '9px 16px', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer', fontSize: 14 }}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void saveTier()}
                  style={{ border: 0, borderRadius: 8, padding: '9px 16px', background: '#0d9488', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: 14, opacity: saving ? 0.7 : 1 }}
                >
                  {saving ? 'Đang lưu...' : 'Lưu hạng'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}