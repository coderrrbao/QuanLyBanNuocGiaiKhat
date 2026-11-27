import { useEffect, useState } from 'react'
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
  const [suppliers, setSuppliers] = useState<SupplierEntity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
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
    contractPrice: 50000,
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

  const handleSaveGeneral = async () => {
    if (!generalForm.name.trim() || !generalForm.phone.trim()) {
      showToast('Vui lòng điền tên đối tác và số điện thoại liên hệ!', 'error')
      return
    }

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
      const record = isCreating
        ? await supplierApi.create(payload)
        : await supplierApi.update(selectedSupplier!.supplierId, payload)
      const saved = mapSupplierRecord(record, supplierItemRecords, ingredientCatalog, productCatalog)
      setSuppliers(previous => isCreating
        ? [saved, ...previous]
        : previous.map(item => item.supplierId === saved.supplierId ? saved : item))
      setSelectedSupplier(saved)
      setIsCreating(false)
      showToast(isCreating ? 'Đã thêm nhà cung cấp.' : 'Đã cập nhật nhà cung cấp.')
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

  const handleAddItem = async () => {
    if (!selectedSupplier || isCreating) {
      showToast('Vui lòng lưu thông tin chung của nhà cung cấp trước khi gán mặt hàng!', 'error')
      return
    }
    const selectedId = Number(newItem.selectedItemId)
    const ingredient = newItem.itemType === 'INGREDIENT'
      ? ingredientCatalog.find(item => item.ingredientId === selectedId)
      : undefined
    const product = newItem.itemType === 'PRODUCT'
      ? productCatalog.find(item => item.productId === selectedId)
      : undefined
    if (!ingredient && !product) {
      showToast('Vui lòng chọn một mặt hàng có trong danh mục.', 'error')
      return
    }

    setError('')
    try {
      const itemToAdd = await supplierItems.create({
        supplierId: selectedSupplier.supplierId,
        itemType: newItem.itemType,
        ingredientId: ingredient?.ingredientId ?? null,
        productId: product?.productId ?? null,
        unitCost: Number(newItem.contractPrice),
      })
      const updatedRecords = [...supplierItemRecords, itemToAdd]
      setSupplierItemRecords(updatedRecords)
      const updatedSupplier = mapSupplierRecord(
        {
          supplierId: selectedSupplier.supplierId,
          supplierCode: selectedSupplier.supplierCode,
          supplierName: selectedSupplier.name,
          phoneNumber: selectedSupplier.phone || null,
          contactPerson: selectedSupplier.contactPerson || null,
          email: selectedSupplier.email || null,
          bankAccountNumber: null,
          bankName: null,
          address: selectedSupplier.address || null,
        },
        updatedRecords,
        ingredientCatalog,
        productCatalog,
      )
      setSuppliers(prev => prev.map(item => item.supplierId === updatedSupplier.supplierId ? updatedSupplier : item))
      setSelectedSupplier(updatedSupplier)
      setNewItem({ itemType: 'INGREDIENT', selectedItemId: '', contractPrice: 50000 })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể thêm mặt hàng vào nhà cung cấp.')
    }
  }

  const handleRemoveItem = async (id: number) => {
    if (!selectedSupplier) return
    if (!window.confirm('Xóa mặt hàng này khỏi danh mục nhà cung cấp?')) return
    try {
      await supplierItems.delete(id)
      const updatedRecords = supplierItemRecords.filter(item => item.supplierItemId !== id)
      setSupplierItemRecords(updatedRecords)
      const updatedSupplier = {
        ...selectedSupplier,
        items: selectedSupplier.items.filter(item => item.id !== id),
      }
      updatedSupplier.supplyCategories = Array.from(new Set(updatedSupplier.items.map(item => item.itemType)))
      setSuppliers(prev => prev.map(item => item.supplierId === updatedSupplier.supplierId ? updatedSupplier : item))
      setSelectedSupplier(updatedSupplier)
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xóa mặt hàng khỏi nhà cung cấp.')
    }
  }

  const handleUpdateItemPrice = async (itemId: number, value: string) => {
    const unitCost = Number(value)
    if (!Number.isFinite(unitCost) || unitCost < 0) {
      setError('Giá nhập phải là số không âm.')
      return
    }
    try {
      const saved = await supplierItems.update(itemId, { unitCost })
      const updatedRecords = supplierItemRecords.map(item => item.supplierItemId === itemId ? saved : item)
      setSupplierItemRecords(updatedRecords)
      const updateItems = (supplier: SupplierEntity) => ({
        ...supplier,
        items: supplier.items.map(item => item.id === itemId ? { ...item, contractPrice: unitCost } : item),
      })
      setSuppliers(previous => previous.map(item => item.supplierId === selectedSupplier?.supplierId ? updateItems(item) : item))
      setSelectedSupplier(previous => previous ? updateItems(previous) : previous)
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể cập nhật giá nhập.')
    }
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
            Hồ sơ pháp nhân, điều khoản công nợ và danh mục hàng hóa cung ứng toàn chuỗi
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

        <div style={{ background: '#fffaf5', border: '1px solid #fed7aa', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#c2410c', textTransform: 'uppercase' }}>Công nợ nhà cung cấp</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#ea580c', margin: '4px 0 2px' }}>—</div>
          <div style={{ fontSize: 12, color: '#9a3412' }}>Schema chưa lưu thông tin công nợ</div>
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
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a' }}>1. Thông tin pháp nhân & Điều khoản</span>
                  <button
                    disabled={saving}
                    onClick={() => void handleSaveGeneral()}
                    style={{
                      background: '#00a884', color: '#fff', border: 'none', borderRadius: 6,
                      padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      boxShadow: '0 1px 3px rgba(0,168,132,0.2)'
                    }}
                  >
                    {saving ? 'Đang lưu...' : 'Lưu thông tin'}
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, background: '#f8fafc', padding: 14, borderRadius: 8, border: '1px solid #e2e8f0' }}>
                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Tên công ty / Đơn vị *</label>
                    <input
                      type="text"
                      value={generalForm.name}
                      onChange={e => setGeneralForm({ ...generalForm, name: e.target.value })}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 4 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Đại diện liên hệ</label>
                    <input
                      type="text"
                      value={generalForm.contactPerson}
                      onChange={e => setGeneralForm({ ...generalForm, contactPerson: e.target.value })}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 4 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Số điện thoại *</label>
                    <input
                      type="text"
                      value={generalForm.phone}
                      onChange={e => setGeneralForm({ ...generalForm, phone: e.target.value })}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 4 }}
                    />
                  </div>

                  <div>
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Địa chỉ kho / Văn phòng</label>
                    <input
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
                    + Thêm mặt hàng cung ứng vào hợp đồng
                  </div>

                  {/* Hàng 1: Chọn mặt hàng có trong danh mục */}
                  <div style={{ display: 'grid', gridTemplateColumns: '170px 1fr', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Phân loại *</label>
                      <select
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
                        value={newItem.selectedItemId}
                        onChange={e => setNewItem({ ...newItem, selectedItemId: e.target.value })}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff' }}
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
                      <input
                        type="number"
                        step="1000"
                        placeholder="50000"
                        value={newItem.contractPrice}
                        onChange={e => setNewItem({ ...newItem, contractPrice: Number(e.target.value) })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, fontWeight: 700, color: '#00a884' }}
                      />
                    </div>

                    {/* Nút thêm mặt hàng: Rộng rãi, hiển thị trọn vẹn chữ và không bị tràn */}
                    <button
                      onClick={handleAddItem}
                      style={{
                        background: 'linear-gradient(135deg, #00a884 0%, #059669 100%)',
                        color: '#fff',
                        border: 'none',
                        borderRadius: 6,
                        padding: '8px 12px',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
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
                      <span>+</span> Thêm mặt hàng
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
                            <input
                              type="number"
                              min="0"
                              defaultValue={item.contractPrice}
                              onBlur={event => {
                                if (Number(event.currentTarget.value) !== item.contractPrice) {
                                  void handleUpdateItemPrice(item.id, event.currentTarget.value)
                                }
                              }}
                              style={{ width: 100, padding: '4px', textAlign: 'right', border: '1px solid #d1d5db', borderRadius: 4 }}
                            /> <span style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>/ {item.unit}</span>
                          </td>

                          <td style={{ padding: '8px 10px', textAlign: 'center' }}>
                            <button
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
                onClick={() => setSelectedSupplier(null)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 18px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}