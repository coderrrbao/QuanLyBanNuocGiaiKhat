import { useEffect, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { customer, membershipTier } from '../lib/api'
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

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export default function Customers() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([])
  const [tiers, setTiers] = useState<MembershipTier[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [tierError, setTierError] = useState('')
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
    setIsFormOpen(true)
  }

  const closeForm = () => {
    setEditingPhone(null)
    setIsFormOpen(false)
  }

  const saveCustomer = async () => {
    if (!form.name.trim() || !form.phone.trim()) {
      setError('Vui lòng nhập họ tên và số điện thoại khách hàng.')
      return
    }
    if (!/^0[35789]\d{8}$/.test(form.phone.trim())) {
      setError('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng đầu số hợp lệ.')
      return
    }

    setSaving(true)
    setError('')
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
      setError(reason instanceof Error ? reason.message : 'Không lưu được khách hàng.')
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
    setIsTierFormOpen(true)
  }

  const closeTierForm = () => {
    setEditingTierCode(null)
    setIsTierFormOpen(false)
  }

  const saveTier = async () => {
    const tierCode = tierForm.tierCode.trim().toUpperCase()
    const tierName = tierForm.tierName.trim()
    const discountPercentage = Number(tierForm.discountPercentage)
    const minSpendingRequired = Number(tierForm.minSpendingRequired)

    if ((!editingTierCode && !tierCode) || tierName.length < 2) {
      setTierError('Vui lòng nhập mã hạng và tên hạng (ít nhất 2 ký tự).')
      return
    }
    if (!Number.isInteger(discountPercentage) || discountPercentage < 0 || discountPercentage > 100) {
      setTierError('Chiết khấu phải là số nguyên từ 0 đến 100%.')
      return
    }
    if (!Number.isFinite(minSpendingRequired) || minSpendingRequired < 0) {
      setTierError('Mức chi tiêu tối thiểu phải lớn hơn hoặc bằng 0.')
      return
    }

    setSaving(true)
    setTierError('')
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
      setTierError(reason instanceof Error ? reason.message : 'Không lưu được hạng thành viên.')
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

  return (
    <div style={{ padding: 'clamp(14px, 3vw, 28px)', maxWidth: 980 }}>
      <div className="section-header">
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, margin: 0 }}>
            {activeTab === 'customers' ? 'Khách hàng' : 'Hạng thành viên'}
          </h1>
          <p style={{ fontSize: 13, color: '#9ca3af', margin: '2px 0 0' }}>
            {activeTab === 'customers' ? 'Danh sách khách hàng và phân hạng thành viên' : 'Thiết lập chiết khấu và mức chi tiêu cho từng hạng'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {activeTab === 'customers' ? (
            <>
              <input
                type="search"
                placeholder="Tìm theo tên, SĐT..."
                value={search}
                onChange={event => setSearch(event.target.value)}
                style={{ width: 220 }}
              />
              <button onClick={openCreate} style={{ border: 0, borderRadius: 6, padding: '8px 12px', background: '#0ea5a0', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                + Thêm khách
              </button>
            </>
          ) : (
            <button onClick={openCreateTier} style={{ border: 0, borderRadius: 6, padding: '8px 12px', background: '#0ea5a0', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              + Thêm hạng
            </button>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Quản lý khách hàng" style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e5e7eb', margin: '18px 0 14px' }}>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'customers'}
          onClick={() => setActiveTab('customers')}
          style={{ padding: '9px 14px', border: 0, borderBottom: `2px solid ${activeTab === 'customers' ? '#0ea5a0' : 'transparent'}`, background: 'transparent', color: activeTab === 'customers' ? '#0f766e' : '#6b7280', fontWeight: 700, cursor: 'pointer' }}
        >
          Khách hàng
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tiers'}
          onClick={() => setActiveTab('tiers')}
          style={{ padding: '9px 14px', border: 0, borderBottom: `2px solid ${activeTab === 'tiers' ? '#0ea5a0' : 'transparent'}`, background: 'transparent', color: activeTab === 'tiers' ? '#0f766e' : '#6b7280', fontWeight: 700, cursor: 'pointer' }}
        >
          Hạng thành viên
        </button>
      </div>

      {error && <p role="alert" style={{ color: '#dc2626', margin: '12px 0' }}>{error}</p>}
      {tierError && (
        <p role="alert" style={{ color: '#dc2626', margin: '12px 0' }}>
          {tierError}{tiers.length === 0 && tiersLoading === false ? (
            <button type="button" onClick={() => setTierReloadKey(value => value + 1)} style={{ marginLeft: 8 }}>Tải lại hạng</button>
          ) : null}
        </p>
      )}
      {activeTab === 'customers' ? <div className="card-scroll">
        <table style={{ minWidth: 720 }}>
          <thead>
            <tr>
              <th>Khách hàng</th>
              <th>Số điện thoại</th>
              <th>Số đơn</th>
              <th>Tổng chi tiêu</th>
              <th>TB/đơn</th>
              <th>Lần cuối ghé</th>
              <th>Phân loại</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {customers.map(c => (
              <tr key={c.id}>
                <td style={{ fontWeight: 500, color: '#0f1117' }}>{c.name}</td>
                <td className="mono" style={{ fontSize: 12 }}>{c.phone}</td>
                <td className="mono">{c.orders}</td>
                <td className="mono" style={{ fontWeight: 600 }}>{fmt(c.totalSpent)}</td>
                <td className="mono" style={{ color: '#6b7280' }}>{fmt(c.orders ? Math.round(c.totalSpent / c.orders) : 0)}</td>
                <td className="mono" style={{ fontSize: 12, color: '#6b7280' }}>{c.lastVisit}</td>
                <td>
                  <span className={`badge ${c.tierId !== null ? 'badge-teal' : 'badge-gray'}`}>
                    {tiers.find(tier => tier.tierId === c.tierId)?.tierName ?? (c.tierId === null ? 'Chưa xếp hạng' : 'Hạng không còn hoạt động')}
                  </span>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>
                  <button onClick={() => openEdit(c)} style={{ marginRight: 6 }}>Sửa</button>
                  <button onClick={() => void deleteCustomer(c)}>Xóa</button>
                </td>
              </tr>
            ))}
            {loading && <tr><td colSpan={8} style={{ padding: 20, textAlign: 'center' }}>Đang tải...</td></tr>}
            {!loading && customers.length === 0 && <tr><td colSpan={8} style={{ padding: 20, textAlign: 'center' }}>Không có khách hàng.</td></tr>}
          </tbody>
        </table>
      </div> : (
        <div className="card-scroll">
          <table style={{ minWidth: 620 }}>
            <thead>
              <tr>
                <th>Mã hạng</th>
                <th>Tên hạng</th>
                <th>Chiết khấu</th>
                <th>Chi tiêu tối thiểu</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map(tier => (
                <tr key={tier.tierId}>
                  <td className="mono">{tier.tierCode}</td>
                  <td style={{ fontWeight: 600, color: '#0f1117' }}>{tier.tierName}</td>
                  <td className="mono">{Number(tier.discountPercentage)}%</td>
                  <td className="mono">{fmt(Number(tier.minSpendingRequired))}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    <button type="button" onClick={() => openEditTier(tier)} style={{ marginRight: 6 }}>Sửa</button>
                    <button type="button" onClick={() => void deleteTier(tier)}>Ngừng dùng</button>
                  </td>
                </tr>
              ))}
              {tiersLoading && <tr><td colSpan={5} style={{ padding: 20, textAlign: 'center' }}>Đang tải hạng thành viên...</td></tr>}
              {!tiersLoading && tiers.length === 0 && <tr><td colSpan={5} style={{ padding: 20, textAlign: 'center' }}>Chưa có hạng thành viên.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {isFormOpen ? (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,.45)', padding: 16 }}>
          <div style={{ width: 'min(420px, 100%)', background: '#fff', borderRadius: 10, padding: 20 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 17 }}>{editingPhone ? 'Sửa khách hàng' : 'Thêm khách hàng'}</h2>
            <label style={{ display: 'block', marginBottom: 12 }}>Họ tên
              <input value={form.name} onChange={event => setForm(previous => ({ ...previous, name: event.target.value }))} style={{ display: 'block', width: '100%', marginTop: 5 }} />
            </label>
            <label style={{ display: 'block', marginBottom: 12 }}>Số điện thoại
              <input value={form.phone} disabled={editingPhone !== null} onChange={event => setForm(previous => ({ ...previous, phone: event.target.value }))} style={{ display: 'block', width: '100%', marginTop: 5 }} />
            </label>
            <label style={{ display: 'block', marginBottom: 12 }}>Giới tính
              <select value={form.gender ?? ''} onChange={event => setForm(previous => ({ ...previous, gender: event.target.value ? event.target.value as CustomerRecord['gender'] : null }))} style={{ display: 'block', width: '100%', marginTop: 5 }}>
                <option value="">Chưa cập nhật</option><option value="male">Nam</option><option value="female">Nữ</option><option value="other">Khác</option>
              </select>
            </label>
            <label style={{ display: 'block', marginBottom: 16 }}>Hạng thành viên
              <select value={form.tierId} onChange={event => setForm(previous => ({ ...previous, tierId: event.target.value }))} disabled={tiersLoading || Boolean(tierError)} style={{ display: 'block', width: '100%', marginTop: 5 }}>
                <option value="">Chưa xếp hạng</option>
                {tiers.map(tier => <option key={tier.tierId} value={tier.tierId}>{tier.tierName} · {Number(tier.discountPercentage)}%</option>)}
              </select>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button onClick={closeForm}>Hủy</button>
              <button disabled={saving} onClick={() => void saveCustomer()}>{saving ? 'Đang lưu...' : 'Lưu'}</button>
            </div>
          </div>
        </div>
      ) : null}

      {isTierFormOpen ? (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(15,23,42,.45)', padding: 16 }}>
          <div style={{ width: 'min(460px, 100%)', background: '#fff', borderRadius: 10, padding: 20 }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 17 }}>{editingTierCode ? 'Sửa hạng thành viên' : 'Thêm hạng thành viên'}</h2>
            <label style={{ display: 'block', marginBottom: 12 }}>Mã hạng
              <input value={tierForm.tierCode} disabled={editingTierCode !== null} onChange={event => setTierForm(previous => ({ ...previous, tierCode: event.target.value }))} maxLength={50} style={{ display: 'block', width: '100%', marginTop: 5 }} />
            </label>
            <label style={{ display: 'block', marginBottom: 12 }}>Tên hạng
              <input value={tierForm.tierName} onChange={event => setTierForm(previous => ({ ...previous, tierName: event.target.value }))} maxLength={100} style={{ display: 'block', width: '100%', marginTop: 5 }} />
            </label>
            <label style={{ display: 'block', marginBottom: 12 }}>Chiết khấu (%)
              <NumericInput min="0" max="100" value={tierForm.discountPercentage} onChange={event => setTierForm(previous => ({ ...previous, discountPercentage: event.target.value }))} style={{ display: 'block', width: '100%', marginTop: 5 }} />
            </label>
            <label style={{ display: 'block', marginBottom: 16 }}>Chi tiêu tối thiểu
              <NumericInput min="0" value={tierForm.minSpendingRequired} onChange={event => setTierForm(previous => ({ ...previous, minSpendingRequired: event.target.value }))} style={{ display: 'block', width: '100%', marginTop: 5 }} />
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" onClick={closeTierForm}>Hủy</button>
              <button type="button" disabled={saving} onClick={() => void saveTier()}>{saving ? 'Đang lưu...' : 'Lưu hạng'}</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
