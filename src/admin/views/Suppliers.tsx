import { useEffect, useRef, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { useToast } from '../components/ToastProvider'
import { ingredient as ingredientApi, product as productApi, supplier as supplierApi, supplierItems } from '../lib/api'
import type { IngredientRecord } from '../lib/api/ingredient'
import type { ProductRecord } from '../lib/api/product'
import type { SupplierItemRecord } from '../lib/api/resource'
import type { SupplierRecord } from '../lib/api/supplier'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export type SupplyItemType = 'INGREDIENT' | 'PRODUCT'

export type SupplierProductConfig = {
  id: number
  itemCode: string
  itemName: string
  itemType: SupplyItemType
  unit: string
  contractPrice: number
  ingredientId: number | null
  productId: number | null
}

export type SupplierEntity = {
  supplierId: number
  supplierCode: string
  name: string
  contactPerson: string
  phone: string
  email: string
  address: string
  supplyCategories: SupplyItemType[]
  items: SupplierProductConfig[]
}

function mapSupplierRecord(
  record: SupplierRecord,
  itemRecords: SupplierItemRecord[],
  ingredients: IngredientRecord[],
  products: ProductRecord[],
): SupplierEntity {
  const items = itemRecords.filter(item => item.supplierId === record.supplierId).map(item => {
    const ingredient = item.ingredientId === null ? undefined : ingredients.find(row => row.ingredientId === item.ingredientId)
    const product = item.productId === null ? undefined : products.find(row => row.productId === item.productId)
    return {
      id: item.supplierItemId,
      itemCode: ingredient?.ingredientCode ?? product?.productCode ?? '',
      itemName: ingredient?.ingredientName ?? product?.productName ?? 'Mặt hàng không còn tồn tại',
      itemType: item.itemType,
      unit: ingredient?.unit ?? product?.unit ?? '',
      contractPrice: Number(item.unitCost),
      ingredientId: item.ingredientId,
      productId: item.productId,
    }
  })
  return {
    supplierId: record.supplierId,
    supplierCode: record.supplierCode,
    name: record.supplierName,
    contactPerson: record.contactPerson ?? '',
    phone: record.phoneNumber ?? '',
    email: record.email ?? '',
    address: record.address ?? '',
    supplyCategories: Array.from(new Set(items.map(item => item.itemType))),
    items,
  }
}

export default function Suppliers() {
  const showToast = useToast()
  const nextDraftItemId = useRef(-1)
  const [suppliers, setSuppliers] = useState<SupplierEntity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({})
  const [supplierItemRecords, setSupplierItemRecords] = useState<SupplierItemRecord[]>([])
  const [ingredientCatalog, setIngredientCatalog] = useState<IngredientRecord[]>([])
  const [productCatalog, setProductCatalog] = useState<ProductRecord[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSupplyCategory, setFilterSupplyCategory] = useState<string>('all')

  const [selectedSupplier, setSelectedSupplier] = useState<SupplierEntity | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const [generalForm, setGeneralForm] = useState({
    supplierCode: '',
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
  })

  const [newItem, setNewItem] = useState({
    itemType: 'INGREDIENT' as SupplyItemType,
    selectedItemId: '',
    contractPrice: '',
  })

  useEffect(() => {
    let active = true
    Promise.all([
      supplierApi.findAll(),
      supplierItems.findAll(),
      ingredientApi.findAll(),
      productApi.findAll(),
    ])
      .then(([records, itemRecords, ingredients, products]) => {
        if (active) {
          setSupplierItemRecords(itemRecords)
          setIngredientCatalog(ingredients)
          setProductCatalog(products)
          setSuppliers(records.map(record => mapSupplierRecord(record, itemRecords, ingredients, products)))
          setError('')
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được nhà cung cấp.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const totalItemsCount = suppliers.reduce((acc, s) => acc + s.items.length, 0)

  const filteredSuppliers = suppliers.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.supplierCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm)
    if (filterSupplyCategory === 'hybrid' && s.supplyCategories.length < 2) return false
    if (filterSupplyCategory === 'ingredient' && (!s.supplyCategories.includes('INGREDIENT') || s.supplyCategories.length > 1)) return false
    if (filterSupplyCategory === 'product' && (!s.supplyCategories.includes('PRODUCT') || s.supplyCategories.length > 1)) return false
    return matchSearch
  })

  const handleOpenCreate = () => {
    setIsCreating(true)
    setFieldErrors({})
    setGeneralForm({
      supplierCode: `NCC-${Date.now().toString().slice(-4)}`,
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
    })
    setSelectedSupplier({
      supplierId: 0,
      supplierCode: '',
      name: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      supplyCategories: [],
      items: []
    })
  }

  const handleOpenDetail = (s: SupplierEntity) => {
    setIsCreating(false)
    setFieldErrors({})
    setGeneralForm({
      supplierCode: s.supplierCode,
      name: s.name,
      contactPerson: s.contactPerson,
      phone: s.phone,
      email: s.email,
      address: s.address,
    })
    setSelectedSupplier(s)
  }

  const handleSaveAll = async () => {
    if (!selectedSupplier) return
    if (!generalForm.name.trim() || !generalForm.phone.trim()) {
      setFieldErrors({
        ...(!generalForm.name.trim() && { name: true }),
        ...(!generalForm.phone.trim() && { phone: true }),
      })
      showToast('Vui lòng điền tên đối tác và số điện thoại liên hệ!', 'error')
      return
    }
    if (!/^0[235789][0-9]{8,9}$/.test(generalForm.phone.trim())) {
      setFieldErrors(previous => ({ ...previous, phone: true }))
      showToast('Số điện thoại phải gồm 10-11 số và bắt đầu bằng 0.', 'error')
      return
    }
    if (generalForm.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(generalForm.email.trim())) {
      setFieldErrors(previous => ({ ...previous, email: true }))
      showToast('Email không đúng định dạng.', 'error')
      return
    }

    setFieldErrors({})
    setSaving(true)
    setError('')
    try {
      const payload = {
        supplierCode: generalForm.supplierCode.trim().toUpperCase(),
        supplierName: generalForm.name.trim(),
        contactPerson: generalForm.contactPerson.trim(),
        phoneNumber: generalForm.phone.trim(),
        email: generalForm.email.trim(),
        address: generalForm.address.trim(),
      }
      const result = await supplierApi.saveWithItems(
        payload,
        selectedSupplier.items.map(item => ({
          itemType: item.itemType,
          ingredientId: item.ingredientId,
          productId: item.productId,
          unitCost: item.contractPrice,
        })),
        isCreating ? undefined : selectedSupplier.supplierId,
      )
      const saved = mapSupplierRecord(result.supplier, result.items, ingredientCatalog, productCatalog)
      setSuppliers(previous => isCreating
        ? [saved, ...previous]
        : previous.map(item => item.supplierId === saved.supplierId ? saved : item))
      setSupplierItemRecords(previous => [
        ...previous.filter(item => item.supplierId !== saved.supplierId),
        ...result.items,
      ])
      setSelectedSupplier(saved)
      setIsCreating(false)
      showToast(isCreating ? 'Đã lưu nhà cung cấp và danh mục hàng hóa.' : 'Đã lưu thông tin nhà cung cấp và danh mục hàng hóa.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được nhà cung cấp.')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteSupplier = async () => {
    if (!selectedSupplier || isCreating) return
    if (!window.confirm(`Xóa nhà cung cấp "${selectedSupplier.name}"?`)) return
    setError('')
    try {
      await supplierApi.delete(selectedSupplier.supplierId)
      setSuppliers(previous => previous.filter(item => item.supplierId !== selectedSupplier.supplierId))
      setSelectedSupplier(null)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không xóa được nhà cung cấp.')
    }
  }

  const handleAddItem = () => {
    if (!selectedSupplier) return
    const selectedId = Number(newItem.selectedItemId)
    const ingredient = newItem.itemType === 'INGREDIENT'
      ? ingredientCatalog.find(item => item.ingredientId === selectedId)
      : undefined
    const product = newItem.itemType === 'PRODUCT'
      ? productCatalog.find(item => item.productId === selectedId)
      : undefined
    if (!ingredient && !product) {
      setFieldErrors(previous => ({ ...previous, selectedItem: true }))
      showToast('Vui lòng chọn một mặt hàng có trong danh mục.', 'error')
      return
    }
    const contractPrice = Number(newItem.contractPrice)
    if (!newItem.contractPrice.trim() || !Number.isFinite(contractPrice) || contractPrice < 0) {
      setFieldErrors(previous => ({ ...previous, contractPrice: true }))
      showToast('Vui lòng nhập giá nhập thỏa thuận hợp lệ.', 'error')
      return
    }
    setFieldErrors(previous => ({ ...previous, selectedItem: false, contractPrice: false }))
    const alreadyAdded = selectedSupplier.items.some(item =>
      newItem.itemType === 'INGREDIENT'
        ? item.ingredientId === ingredient?.ingredientId
        : item.productId === product?.productId,
    )
    if (alreadyAdded) {
      showToast('Mặt hàng này đã có trong danh mục nhà cung cấp.', 'error')
      return
    }
    const draftItem: SupplierProductConfig = {
      id: nextDraftItemId.current--,
      itemCode: ingredient?.ingredientCode ?? product!.productCode,
      itemName: ingredient?.ingredientName ?? product!.productName,
      itemType: newItem.itemType,
      unit: ingredient?.unit ?? product!.unit,
      contractPrice,
      ingredientId: ingredient?.ingredientId ?? null,
      productId: product?.productId ?? null,
    }
    setSelectedSupplier(previous => previous
      ? { ...previous, items: [...previous.items, draftItem], supplyCategories: Array.from(new Set([...previous.supplyCategories, draftItem.itemType])) }
      : previous)
    setNewItem({ itemType: 'INGREDIENT', selectedItemId: '', contractPrice: '' })
  }

  const handleRemoveItem = (id: number) => {
    if (!selectedSupplier) return
    if (!window.confirm('Xóa mặt hàng này khỏi danh mục nhà cung cấp?')) return
    const items = selectedSupplier.items.filter(item => item.id !== id)
    setSelectedSupplier({
      ...selectedSupplier,
      items,
      supplyCategories: Array.from(new Set(items.map(item => item.itemType))),
    })
  }

  const handleUpdateItemPrice = (itemId: number, value: string) => {
    const unitCost = Number(value)
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      setFieldErrors(previous => ({ ...previous, [`itemPrice-${itemId}`]: true }))
      showToast('Giá nhập phải là số không âm.', 'error')
      return
    }
    setFieldErrors(previous => ({ ...previous, [`itemPrice-${itemId}`]: false }))
    setSelectedSupplier(previous => previous
      ? {
          ...previous,
          items: previous.items.map(item => item.id === itemId ? { ...item, contractPrice: unitCost } : item),
        }
      : previous)
  }

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>

      {error && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 12px' }}>{error}</p>}

      {/* 1. Tiêu đề & Nút thêm Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>
            Quản lý Nhà Cung Cấp & Bảng Giá Nhập
          </h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
            Hồ sơ nhà cung cấp và danh mục hàng hóa cung ứng toàn chuỗi
          </p>
        </div>

        {/* Nút Thêm Nhà Cung Cấp mới tinh chỉnh màu sắc */}
        <button
          onClick={handleOpenCreate}
          style={{
            background: 'linear-gradient(135deg, #00a884 0%, #059669 100%)',
            color: '#fff',
            border: 'none',
            borderRadius: 8,
            padding: '9px 18px',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            boxShadow: '0 2px 6px rgba(0, 168, 132, 0.25)',
            transition: 'all 0.15s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.92'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
        >
          <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Thêm nhà cung cấp
        </button>
      </div>

      {/* 2. Chỉ số tóm tắt */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Tổng đối tác cung ứng</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#111827', margin: '4px 0 2px' }}>{suppliers.length} đơn vị</div>
          <div style={{ fontSize: 12, color: '#059669' }}>Danh sách hồ sơ trong database</div>
        </div>

        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#047857', textTransform: 'uppercase' }}>Tổng mặt hàng cung ứng</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#059669', margin: '4px 0 2px' }}>{totalItemsCount} mặt hàng</div>
          <div style={{ fontSize: 12, color: '#065f46' }}>Nguyên liệu thô & hàng bán sẵn</div>
        </div>
      </div>

      {/* 3. Bộ lọc chuyên nghiệp */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Tìm tên nhà cung cấp, mã NCC, SĐT..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          style={{ width: 260, padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Phân loại cung cấp:</label>
          <select
            value={filterSupplyCategory}
            onChange={e => setFilterSupplyCategory(e.target.value)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả phân loại</option>
            <option value="hybrid">Cung ứng hỗn hợp (Cả 2 nhóm)</option>
            <option value="ingredient">Nguyên vật liệu pha chế</option>
            <option value="product">Sản phẩm thương mại đóng gói</option>
          </select>
        </div>

        <div style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>
          Đang hiển thị <strong>{filteredSuppliers.length}</strong> đối tác
        </div>
      </div>

      {/* 4. Bảng danh sách Nhà cung cấp */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 900 }}>
          <thead>
            <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>NHÀ CUNG CẤP</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>LIÊN HỆ & ĐỊA CHỈ</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>PHÂN LOẠI CUNG CẤP</th>
              <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>DANH MỤC HÀNG</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', width: 120 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center' }}>Đang tải nhà cung cấp...</td></tr>}
            {!loading && filteredSuppliers.length === 0 && <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center' }}>Không có nhà cung cấp.</td></tr>}
            {filteredSuppliers.map(s => {
              const isHybrid = s.supplyCategories.length >= 2
              const hasIngredients = s.supplyCategories.includes('INGREDIENT')
              const hasProducts = s.supplyCategories.includes('PRODUCT')

              return (
                <tr key={s.supplierId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11.5, color: '#475569' }}>
                      {s.supplierCode}
                    </div>
                    <div style={{ fontWeight: 600, color: '#111827', marginTop: 2 }}>{s.name}</div>
                  </td>

                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ fontWeight: 500, color: '#374151' }}>{s.contactPerson} · <span style={{ fontFamily: 'monospace' }}>{s.phone}</span></div>
                    <div style={{ fontSize: 11, color: '#6b7280', maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.address}
                    </div>
                  </td>

                  <td style={{ padding: '12px 16px' }}>
                    {isHybrid ? (
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: '#fdf4ff', color: '#9333ea', border: '1px solid #f0abfc' }}>
                        Cung ứng hỗn hợp
                      </span>
                    ) : hasIngredients ? (
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}>
                        Nguyên vật liệu
                      </span>
                    ) : hasProducts ? (
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                        Sản phẩm đóng gói
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: '#9ca3af' }}>Chưa cấu hình</span>
                    )}
                  </td>

                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span style={{
                      fontSize: 12, fontWeight: 700, color: '#0f172a',
                      background: '#f1f5f9', padding: '3px 9px', borderRadius: 12
                    }}>
                      {s.items.length} mặt hàng
                    </span>
                  </td>

                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <button
                      onClick={() => handleOpenDetail(s)}
                      style={{
                        border: '1px solid #d1d5db', background: '#fff', color: '#111827',
                        padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = '#00a884'
                        e.currentTarget.style.color = '#00a884'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = '#d1d5db'
                        e.currentTarget.style.color = '#111827'
                      }}
                    >
                      Hồ sơ chi tiết
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* =========================================================
          MODAL GỘP: HỒ SƠ NHÀ CUNG CẤP & BẢNG GIÁ HÀNG HÓA
      ========================================================= */}
      {selectedSupplier && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={() => setSelectedSupplier(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 10, width: '100%', maxWidth: 880, maxHeight: '92vh',
              display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div style={{ padding: '16px 22px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>
                  {isCreating ? 'Thêm mới Nhà cung cấp' : `Hồ sơ đối tác: ${selectedSupplier.name}`}
                </h2>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  Mã quản lý: <strong style={{ fontFamily: 'monospace' }}>{generalForm.supplierCode}</strong>
                </div>
              </div>
              <button onClick={() => setSelectedSupplier(null)} style={{ background: 'none', border: 'none', fontSize: 20, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            {/* Thân Modal cuộn */}
            <div style={{ padding: '20px 22px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 22 }}>

              {/* PHẦN 1: THÔNG TIN PHÁP NHÂN & HỢP ĐỒNG */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>1. Thông tin nhà cung cấp</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Tên công ty / Đơn vị *</label>
                    <input
                      disabled={saving}
                      type="text"
                      value={generalForm.name}
                      onChange={e => {
                        setGeneralForm({ ...generalForm, name: e.target.value })
                        setFieldErrors(previous => ({ ...previous, name: false }))
                      }}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: `1px solid ${fieldErrors.name ? '#f87171' : '#cbd5e1'}`, borderRadius: 4, background: fieldErrors.name ? '#fffafa' : '#fff' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Đại diện liên hệ</label>
                    <input
                      disabled={saving}
                      type="text"
                      value={generalForm.contactPerson}
                      onChange={e => setGeneralForm({ ...generalForm, contactPerson: e.target.value })}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 4 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Số điện thoại *</label>
                    <input
                      disabled={saving}
                      type="tel"
                      inputMode="numeric"
                      pattern="0[235789][0-9]{8,9}"
                      maxLength={11}
                      required
                      value={generalForm.phone}
                      onChange={e => {
                        setGeneralForm({ ...generalForm, phone: e.target.value.replace(/\D/g, '').slice(0, 11) })
                        setFieldErrors(previous => ({ ...previous, phone: false }))
                      }}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: `1px solid ${fieldErrors.phone ? '#f87171' : '#cbd5e1'}`, borderRadius: 4, background: fieldErrors.phone ? '#fffafa' : '#fff' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Email</label>
                    <input
                      disabled={saving}
                      type="email"
                      inputMode="email"
                      maxLength={100}
                      value={generalForm.email}
                      onChange={e => {
                        setGeneralForm({ ...generalForm, email: e.target.value })
                        setFieldErrors(previous => ({ ...previous, email: false }))
                      }}
                      placeholder="lienhe@congty.vn"
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: `1px solid ${fieldErrors.email ? '#f87171' : '#cbd5e1'}`, borderRadius: 4, background: fieldErrors.email ? '#fffafa' : '#fff' }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Địa chỉ kho / Văn phòng</label>
                    <input
                      disabled={saving}
                      type="text"
                      value={generalForm.address}
                      onChange={e => setGeneralForm({ ...generalForm, address: e.target.value })}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 4 }}
                    />
                  </div>
                </div>
              </div>

              {/* PHẦN 2: DANH MỤC HÀNG HÓA CUNG ỨNG & BẢNG GIÁ */}
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginBottom: 10 }}>
                  2. Danh mục mặt hàng cung ứng & Bảng giá nhập ({selectedSupplier.items.length})
                </div>

                {/* Form thêm nhanh mặt hàng - Chia 2 hàng chuẩn UX, không tràn chữ */}
                <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 16 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 10 }}>
                    + Thêm mặt hàng vào danh sách (chưa lưu)
                  </div>

                  {/* Hàng 1: Chọn mặt hàng có trong danh mục */}
                  <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Phân loại *</label>
                      <select
                        disabled={saving}
                        value={newItem.itemType}
                        onChange={e => setNewItem({ ...newItem, itemType: e.target.value as SupplyItemType, selectedItemId: '' })}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff' }}
                      >
                        <option value="INGREDIENT">☕ Nguyên liệu</option>
                        <option value="PRODUCT">🥐 Sản phẩm</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Mặt hàng *</label>
                      <select
                        disabled={saving}
                        value={newItem.selectedItemId}
                        onChange={e => {
                          setNewItem({ ...newItem, selectedItemId: e.target.value })
                          setFieldErrors(previous => ({ ...previous, selectedItem: false }))
                        }}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: `1px solid ${fieldErrors.selectedItem ? '#f87171' : '#cbd5e1'}`, borderRadius: 6, background: fieldErrors.selectedItem ? '#fffafa' : '#fff' }}
                      >
                        <option value="">Chọn mặt hàng</option>
                        {newItem.itemType === 'INGREDIENT'
                          ? ingredientCatalog.map(item => <option key={item.ingredientId} value={item.ingredientId}>{item.ingredientCode} · {item.ingredientName} ({item.unit})</option>)
                          : productCatalog.map(item => <option key={item.productId} value={item.productId}>{item.productCode} · {item.productName} ({item.unit})</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Giá thỏa thuận */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 160px', gap: 10, alignItems: 'flex-end' }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Giá nhập thỏa thuận (₫) *</label>
                      <NumericInput
                        disabled={saving}
                        min="0"
                        required
                        placeholder="Nhập giá"
                        value={newItem.contractPrice}
                        onChange={e => {
                          setNewItem({ ...newItem, contractPrice: e.target.value })
                          setFieldErrors(previous => ({ ...previous, contractPrice: false }))
                        }}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 12.5, border: `1px solid ${fieldErrors.contractPrice ? '#f87171' : '#cbd5e1'}`, borderRadius: 6, fontWeight: 700, color: '#00a884', background: fieldErrors.contractPrice ? '#fffafa' : '#fff' }}
                      />
                    </div>

                    {/* Nút thêm mặt hàng: Rộng rãi, hiển thị trọn vẹn chữ và không bị tràn */}
                    <button
                      disabled={saving}
                      onClick={handleAddItem}
                      style={{
                        background: 'linear-gradient(135deg, #00a884 0%, #059669 100%)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        padding: '8px 12px',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        height: 35,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 5px rgba(0, 168, 132, 0.25)',
                        transition: 'opacity 0.15s ease'
                      }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                    >
                      <span>+</span> Thêm vào danh sách
                    </button>
                  </div>
                </div>

                {/* Bảng kê hàng hóa */}
                {selectedSupplier.items.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 24, color: '#9ca3af', border: '1px dashed #cbd5e1', borderRadius: 8, fontSize: 12.5 }}>
                    Chưa có mặt hàng nào được liên kết với nhà cung cấp này.
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b' }}>MÃ & TÊN HÀNG</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b' }}>PHÂN LOẠI</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: '#64748b' }}>GIÁ THỎA THUẬN</th>
                        <th style={{ padding: '8px 10px', width: 36 }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedSupplier.items.map(item => (
                        <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                          <td style={{ padding: '8px 10px' }}>
                            <span style={{ fontFamily: 'monospace', color: '#64748b', marginRight: 6 }}>{item.itemCode}</span>
                            <strong style={{ color: '#0f172a' }}>{item.itemName}</strong>
                          </td>

                          <td style={{ padding: '8px 10px' }}>
                            {item.itemType === 'INGREDIENT' ? (
                              <span style={{ fontSize: 11, color: '#047857', background: '#ecfdf5', padding: '1px 6px', borderRadius: 4 }}>Nguyên liệu</span>
                            ) : (
                              <span style={{ fontSize: 11, color: '#1d4ed8', background: '#eff6ff', padding: '1px 6px', borderRadius: 4 }}>Sản phẩm</span>
                            )}
                          </td>

                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: 700, color: '#00a884', fontFamily: 'monospace' }}>
                            <NumericInput
                              min="0"
                              value={item.contractPrice}
                              disabled={saving}
                              onChange={event => handleUpdateItemPrice(item.id, event.currentTarget.value)}
                              style={{ width: 100, padding: '4px', textAlign: 'right', border: `1px solid ${fieldErrors[`itemPrice-${item.id}`] ? '#f87171' : '#d1d5db'}`, borderRadius: 4, background: fieldErrors[`itemPrice-${item.id}`] ? '#fffafa' : '#fff' }}
                            /> <span style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>/ {item.unit}</span>
                          </td>

                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <button
                              disabled={saving}
                              onClick={() => handleRemoveItem(item.id)}
                              style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: 14, cursor: 'pointer' }}
                              title="Xóa khỏi danh mục"
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

            </div>

            {/* Footer Modal */}
            <div style={{ padding: '12px 22px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', background: '#fafbfc' }}>
              {!isCreating && (
                <button
                  onClick={() => void handleDeleteSupplier()}
                  style={{ marginRight: 'auto', border: '1px solid #fecaca', background: '#fff', color: '#dc2626', padding: '6px 12px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
                >
                  Xóa nhà cung cấp
                </button>
              )}
              <button
                disabled={saving}
                onClick={() => setSelectedSupplier(null)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 18px', borderRadius: 6, fontSize: 12.5, cursor: saving ? 'not-allowed' : 'pointer' }}
              >
                Hủy
              </button>
              <button
                disabled={saving}
                onClick={() => void handleSaveAll()}
                style={{ border: 0, background: '#00a884', color: '#fff', padding: '6px 18px', borderRadius: 6, fontSize: 12.5, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer' }}
              >
                {saving ? 'Đang lưu...' : 'Lưu tất cả'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}