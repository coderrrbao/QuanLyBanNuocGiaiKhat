import { useEffect, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { branch as branchApi, promotion as promotionApi } from '../lib/api'
import type { PromotionRecord } from '../lib/api/promotion'
import { apiRequest } from '../lib/api/client'
import type { ProductRecord } from '../lib/api/product'

type Promotion = {
  id: string
  code: string
  name: string
  description: string
  type: 'VOUCHER' | 'AUTO'
  targetType: 'all' | 'category' | 'product'
  scope: string
  scopeName: string
  discountText: string
  conditionText: string
  startDate: string
  endDate: string
  status: 'active' | 'scheduled' | 'ended'
  promotionCode: string
  voucherCode: string | null
  branchId: number | null
  categoryId: number | null
  productId: number | null
  discountPercentage: number
}

type BranchOption = { id: number; name: string }
type CategoryOption = { categoryId: number; categoryName: string }

function mapPromotion(
  record: PromotionRecord,
  branches: BranchOption[],
  categories: CategoryOption[],
  products: ProductRecord[],
): Promotion {
  const today = new Date().toISOString().slice(0, 10)
  const startDate = record.startDate ? String(record.startDate).slice(0, 10) : today
  const endDate = record.endDate ? String(record.endDate).slice(0, 10) : today

  const status = endDate < today ? 'ended' : startDate > today ? 'scheduled' : 'active'
  const branch = branches.find(item => item.id === record.branchId)

  return {
    id: String(record.promotionId),
    code: record.voucherCode ?? record.promotionCode,
    name: record.promotionName,
    description: record.categoryId
      ? `Áp dụng danh mục ${categories.find(item => item.categoryId === record.categoryId)?.categoryName ?? `#${record.categoryId}`}`
      : record.productId
        ? `Áp dụng sản phẩm ${products.find(item => item.productId === record.productId)?.productName ?? `#${record.productId}`}`
        : 'Áp dụng tất cả mặt hàng',
    type: record.promotionType,
    targetType: record.productId !== null ? 'product' : record.categoryId !== null ? 'category' : 'all',
    scope: record.branchId === null ? 'all' : String(record.branchId),
    scopeName: branch?.name ?? (record.branchId === null ? 'Toàn hệ thống' : `Chi nhánh #${record.branchId}`),
    discountText: `Giảm ${record.discountPercentage}%`,
    conditionText: record.categoryId
      ? categories.find(item => item.categoryId === record.categoryId)?.categoryName ?? `Danh mục #${record.categoryId}`
      : record.productId
        ? products.find(item => item.productId === record.productId)?.productName ?? `Sản phẩm #${record.productId}`
        : 'Tất cả mặt hàng',
    startDate,
    endDate,
    status,
    promotionCode: record.promotionCode,
    voucherCode: record.voucherCode,
    branchId: record.branchId,
    categoryId: record.categoryId,
    productId: record.productId,
    discountPercentage: record.discountPercentage,
  }
}

export default function Promotions() {
  const [promos, setPromos] = useState<Promotion[]>([])
  const [branches, setBranches] = useState<BranchOption[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [editing, setEditing] = useState<Promotion | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [scopeFilter, setScopeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  useEffect(() => {
    let active = true
    Promise.all([
      promotionApi.findAll(),
      branchApi.findAll({ limit: 100 }),
      apiRequest<CategoryOption[]>('catalog/categories'),
      apiRequest<ProductRecord[]>('product'),
    ])
      .then(([records, branchResult, categoryRows, productRows]) => {
        if (!active) return
        const branchOptions = branchResult.data.map(branch => ({ id: branch.id, name: branch.name }))
        setBranches(branchOptions)
        setCategories(categoryRows)
        setProducts(productRows)
        setPromos(records.map(record => mapPromotion(record, branchOptions, categoryRows, productRows)))
        setError('')
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được khuyến mãi.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const openCreate = () => {
    setIsCreating(true)
    const today = new Date().toISOString().slice(0, 10)
    setEditing({
      id: '',
      code: '',
      name: '',
      description: '',
      type: 'AUTO',
      targetType: 'all',
      scope: 'all',
      scopeName: 'Toàn hệ thống',
      discountText: '',
      conditionText: '',
      startDate: today,
      endDate: today,
      status: 'active',
      promotionCode: `PROMO-${Date.now()}`,
      voucherCode: '',
      branchId: null,
      categoryId: null,
      productId: null,
      discountPercentage: 10,
    })
  }

  const savePromotion = async () => {
    if (!editing) return
    if (editing.name.trim().length < 2) {
      setError('Tên chương trình phải có ít nhất 2 ký tự.')
      return
    }
    if (editing.type === 'VOUCHER' && !editing.voucherCode?.trim()) {
      setError('Vui lòng nhập mã voucher.')
      return
    }
    if (editing.targetType === 'category' && (
      editing.categoryId === null || !categories.some(category => category.categoryId === editing.categoryId)
    )) {
      setError('Vui lòng chọn danh mục áp dụng hợp lệ.')
      return
    }
    if (editing.targetType === 'product' && (
      editing.productId === null || !products.some(product => product.productId === editing.productId)
    )) {
      setError('Vui lòng chọn sản phẩm áp dụng hợp lệ.')
      return
    }
    if (editing.startDate > editing.endDate) {
      setError('Ngày bắt đầu không được lớn hơn ngày kết thúc.')
      return
    }
    if (!Number.isFinite(editing.discountPercentage) || editing.discountPercentage < 0 || editing.discountPercentage > 100) {
      setError('Phần trăm giảm phải nằm trong khoảng từ 0 đến 100.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const input = {
        promotionCode: editing.promotionCode.trim().toUpperCase(),
        promotionName: editing.name.trim(),
        promotionType: editing.type,
        voucherCode: editing.type === 'VOUCHER' ? (editing.voucherCode?.trim().toUpperCase() || null) : null,
        categoryId: editing.targetType === 'category' ? editing.categoryId : null,
        productId: editing.targetType === 'product' ? editing.productId : null,
        branchId: editing.branchId,
        discountPercentage: editing.discountPercentage,
        startDate: editing.startDate,
        endDate: editing.endDate,
      }

      const record = isCreating
        ? await promotionApi.create(input)
        : await promotionApi.updateByCode(editing.promotionCode, {
          promotionName: input.promotionName,
          promotionType: input.promotionType,
          voucherCode: input.voucherCode,
          categoryId: input.categoryId,
          productId: input.productId,
          branchId: input.branchId,
          discountPercentage: input.discountPercentage,
          startDate: input.startDate,
          endDate: input.endDate,
        })

      const saved = mapPromotion(record, branches, categories, products)
      setPromos(previous => isCreating
        ? [saved, ...previous]
        : previous.map(item => item.promotionCode === saved.promotionCode ? saved : item))
      setEditing(null)
      setIsCreating(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được khuyến mãi.')
    } finally {
      setSaving(false)
    }
  }

  const stopPromotion = async (promo: Promotion) => {
    const yesterday = new Date()
    yesterday.setDate(yesterday.getDate() - 1)
    const endDate = yesterday.toISOString().slice(0, 10)
    try {
      const record = await promotionApi.updateByCode(promo.promotionCode, { endDate })
      const updated = mapPromotion(record, branches, categories, products)
      setPromos(previous => previous.map(item => item.promotionCode === promo.promotionCode ? updated : item))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không dừng được khuyến mãi.')
    }
  }

  const deletePromotion = async (promo: Promotion) => {
    if (!window.confirm(`Xóa khuyến mãi "${promo.name}"?`)) return
    try {
      await promotionApi.deleteByCode(promo.promotionCode)
      setPromos(previous => previous.filter(item => item.promotionCode !== promo.promotionCode))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không xóa được khuyến mãi.')
    }
  }

  const filtered = promos.filter(p => {
    if (scopeFilter !== 'all' && p.scope !== scopeFilter) return false
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    return true
  })

  const activeCount = promos.filter(p => p.status === 'active').length
  const scheduledCount = promos.filter(p => p.status === 'scheduled').length
  const endedCount = promos.filter(p => p.status === 'ended').length

  return (
    <div style={{ padding: '20px 24px', color: '#1f2937' }}>
      {error && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 12px' }}>{error}</p>}
      
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 18 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Đang chạy</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', margin: '4px 0 2px' }}>{activeCount} chiến dịch</div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Theo ngày áp dụng đã lưu</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Sắp chạy</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0284c7', margin: '4px 0 2px' }}>{scheduledCount} chiến dịch</div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Ngày bắt đầu trong tương lai</div>
        </div>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Đã kết thúc</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#64748b', margin: '4px 0 2px' }}>{endedCount} chiến dịch</div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Ngày kết thúc đã qua</div>
        </div>
      </div>

      {/* 2. Thanh lọc */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
            <span style={{ color: '#4b5563', fontWeight: 500 }}>Phạm vi áp dụng:</span>
            <select
              value={scopeFilter}
              onChange={e => setScopeFilter(e.target.value)}
              style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value="all">🌐 Toàn hệ thống</option>
              {branches.map(branch => <option key={branch.id} value={branch.id}>🏬 {branch.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
            <span style={{ color: '#4b5563', fontWeight: 500 }}>Trạng thái:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang chạy</option>
              <option value="scheduled">Sắp chạy</option>
              <option value="ended">Đã dừng</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: '#6b7280' }}>
            {loading ? 'Đang tải...' : <>Đang hiển thị <strong>{filtered.length}</strong> chiến dịch</>}
          </span>
          <button onClick={openCreate} style={{ border: 0, borderRadius: 5, padding: '7px 12px', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>+ Tạo khuyến mãi</button>
        </div>
      </div>

      {/* 3. Bảng dữ liệu Khuyến mãi */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 820 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                <th style={{ padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>
                  MÃ & TÊN CHƯƠNG TRÌNH
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 145, whiteSpace: 'nowrap' }}>
                  PHẠM VI
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 175, whiteSpace: 'nowrap' }}>
                  ĐỐI TƯỢNG & MỨC GIẢM
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 180, whiteSpace: 'nowrap' }}>
                  THỜI GIAN ÁP DỤNG
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 95, whiteSpace: 'nowrap' }}>
                  TRẠNG THÁI
                </th>
                <th style={{ padding: '12px 14px', textAlign: 'right', width: 155, whiteSpace: 'nowrap' }}>
                  THAO TÁC
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <span style={{
                          background: '#ecfdf5',
                          color: '#047857',
                          border: '1px solid #a7f3d0',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontSize: 10.5,
                          fontWeight: 700,
                          fontFamily: 'monospace'
                        }}>
                          {p.code}
                        </span>
                        <span style={{
                          background: '#f1f5f9',
                          color: '#64748b',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontSize: 10.5,
                          fontWeight: 500
                        }}>
                          {p.type === 'VOUCHER' ? 'Mã Voucher' : 'Tự động'}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{p.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, lineHeight: 1.35 }}>
                        {p.description}
                      </div>
                    </td>

                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 8px',
                        borderRadius: 9999,
                        fontSize: 11,
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        background: p.scope === 'all' ? '#eff6ff' : '#fef3c7',
                        color: p.scope === 'all' ? '#1d4ed8' : '#92400e',
                        border: `1px solid ${p.scope === 'all' ? '#bfdbfe' : '#fde68a'}`
                      }}>
                        <span>{p.scope === 'all' ? '🌐' : '🏬'}</span>
                        <span>{p.scopeName}</span>
                      </span>
                    </td>

                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                      <div style={{ color: '#059669', fontWeight: 700, fontSize: 13 }}>
                        {p.discountText}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 1 }}>
                        {p.conditionText}
                      </div>
                    </td>

                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: 11.5, color: '#334155', fontFamily: 'monospace' }}>
                        {p.startDate} → {p.endDate}
                      </span>
                    </td>

                    <td style={{ padding: '12px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {p.status === 'active' && (
                        <span style={{ color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                          Đang chạy
                        </span>
                      )}
                      {p.status === 'scheduled' && (
                        <span style={{ color: '#0284c7', background: '#f0f9ff', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                          Sắp chạy
                        </span>
                      )}
                      {p.status === 'ended' && (
                        <span style={{ color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                          Đã dừng
                        </span>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          onClick={() => { setIsCreating(false); setEditing({ ...p, categoryId: p.productId ? null : p.categoryId }) }}
                          style={{
                            padding: '3px 8px',
                            fontSize: 11,
                            fontWeight: 500,
                            border: '1px solid #cbd5e1',
                            borderRadius: 4,
                            background: '#fff',
                            color: '#334155',
                            cursor: 'pointer'
                          }}
                        >
                          Sửa
                        </button>
                        {p.status !== 'ended' && (
                          <button
                            onClick={() => void stopPromotion(p)}
                            style={{
                              padding: '3px 8px',
                              fontSize: 11,
                              fontWeight: 500,
                              border: '1px solid #fecaca',
                              borderRadius: 4,
                              background: '#fff5f5',
                              color: '#dc2626',
                              cursor: 'pointer'
                            }}
                          >
                            Dừng
                          </button>
                        )}
                        <button
                          onClick={() => void deletePromotion(p)}
                          style={{ padding: '3px 8px', fontSize: 11, border: '1px solid #fecaca', borderRadius: 4, background: '#fff', color: '#dc2626', cursor: 'pointer' }}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div
          onClick={() => setEditing(null)}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(15,23,42,.45)', display: 'grid', placeItems: 'center', padding: 16 }}
        >
          <div onClick={event => event.stopPropagation()} style={{ background: '#fff', borderRadius: 10, padding: 20, width: 'min(100%, 520px)' }}>
            <h2 style={{ margin: '0 0 16px', fontSize: 18 }}>{isCreating ? 'Tạo khuyến mãi' : 'Sửa khuyến mãi'}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label style={{ fontSize: 12 }}>Mã chương trình
                <input value={editing.promotionCode} disabled={!isCreating} onChange={event => setEditing({ ...editing, promotionCode: event.target.value })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }} />
              </label>
              <label style={{ fontSize: 12 }}>Tên chương trình
                <input value={editing.name} onChange={event => setEditing({ ...editing, name: event.target.value })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }} />
              </label>
              <label style={{ fontSize: 12 }}>Loại
                <select value={editing.type} onChange={event => setEditing({ ...editing, type: event.target.value as Promotion['type'] })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }}>
                  <option value="AUTO">Tự động</option>
                  <option value="VOUCHER">Voucher</option>
                </select>
              </label>
              {editing.type === 'VOUCHER' && (
                <label style={{ fontSize: 12 }}>Mã voucher
                  <input value={editing.voucherCode ?? ''} onChange={event => setEditing({ ...editing, voucherCode: event.target.value })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }} />
                </label>
              )}
              <label style={{ fontSize: 12 }}>Đối tượng áp dụng
                <select
                  value={editing.targetType}
                  onChange={event => {
                    const target = event.target.value
                    setEditing({
                      ...editing,
                      targetType: target as Promotion['targetType'],
                      categoryId: target === 'category' ? editing.categoryId : null,
                      productId: target === 'product' ? editing.productId : null,
                    })
                  }}
                  style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }}
                >
                  <option value="all">Tất cả mặt hàng</option>
                  <option value="category">Theo danh mục</option>
                  <option value="product">Theo sản phẩm</option>
                </select>
              </label>
              {editing.targetType === 'category' ? (
                <label style={{ fontSize: 12 }}>Danh mục
                  <select value={editing.categoryId ?? ''} onChange={event => setEditing({ ...editing, categoryId: event.target.value ? Number(event.target.value) : null, productId: null })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }}>
                    <option value="">Chọn danh mục</option>
                    {categories.map(category => <option key={category.categoryId} value={category.categoryId}>{category.categoryName}</option>)}
                  </select>
                </label>
              ) : null}
              {editing.targetType === 'product' ? (
                <label style={{ fontSize: 12 }}>Sản phẩm
                  <select value={editing.productId ?? ''} onChange={event => setEditing({ ...editing, productId: event.target.value ? Number(event.target.value) : null, categoryId: null })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }}>
                    <option value="">Chọn sản phẩm</option>
                    {products.map(product => <option key={product.productId} value={product.productId}>{product.productName}</option>)}
                  </select>
                </label>
              ) : null}
              <label style={{ fontSize: 12 }}>Chi nhánh
                <select value={editing.branchId ?? ''} onChange={event => setEditing({ ...editing, branchId: event.target.value ? Number(event.target.value) : null })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }}>
                  <option value="">Toàn hệ thống</option>
                  {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </label>
              <label style={{ fontSize: 12 }}>Giảm (%)
                <NumericInput min="0" max="100" value={editing.discountPercentage} onChange={event => setEditing({ ...editing, discountPercentage: Number(event.target.value) })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }} />
              </label>
              <label style={{ fontSize: 12 }}>Ngày bắt đầu
                <input type="date" value={editing.startDate} onChange={event => setEditing({ ...editing, startDate: event.target.value })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }} />
              </label>
              <label style={{ fontSize: 12 }}>Ngày kết thúc
                <input type="date" value={editing.endDate} onChange={event => setEditing({ ...editing, endDate: event.target.value })} style={{ display: 'block', width: '100%', marginTop: 4, padding: 8 }} />
              </label>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 18 }}>
              <button onClick={() => setEditing(null)} style={{ padding: '7px 12px' }}>Hủy</button>
              <button disabled={saving} onClick={() => void savePromotion()} style={{ padding: '7px 14px', border: 0, borderRadius: 5, background: '#059669', color: '#fff', fontWeight: 700 }}>
                {saving ? 'Đang lưu...' : 'Lưu'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}