import { useState } from 'react'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export type SupplyItemType = 'INGREDIENT' | 'PRODUCT'

export type SupplierProductConfig = {
  id: string
  itemCode: string
  itemName: string
  itemType: SupplyItemType
  unit: string
  contractPrice: number
  leadTimeDays: number
  packageSpec: string
}

export type SupplierEntity = {
  supplierId: number
  supplierCode: string
  name: string
  taxCode: string
  contactPerson: string
  phone: string
  email: string
  address: string
  paymentTerms: 'COD' | 'NET15' | 'NET30' | 'NET45'
  currentDebt: number
  status: 'active' | 'inactive'
  supplyCategories: SupplyItemType[]
  items: SupplierProductConfig[]
}

const initialSuppliers: SupplierEntity[] = [
  {
    supplierId: 1,
    supplierCode: 'NCC-VINAMILK',
    name: 'Công ty Cổ phần Sữa Việt Nam (Vinamilk)',
    taxCode: '0300588569',
    contactPerson: 'Nguyễn Thanh Tùng',
    phone: '0903123456',
    email: 'tung.nt@vinamilk.com.vn',
    address: '10 Tân Trào, P. Tân Phú, Quận 7, TP.HCM',
    paymentTerms: 'NET30',
    currentDebt: 42500000,
    status: 'active',
    supplyCategories: ['INGREDIENT', 'PRODUCT'],
    items: [
      { id: 'SC-101', itemCode: 'ING002', itemName: 'Sữa đặc Ông Thọ', itemType: 'INGREDIENT', unit: 'Hộp', contractPrice: 21000, leadTimeDays: 2, packageSpec: 'Thùng 48 hộp' },
      { id: 'SC-102', itemCode: 'ING005', itemName: 'Sữa tươi thanh trùng 1L', itemType: 'INGREDIENT', unit: 'Hộp', contractPrice: 32000, leadTimeDays: 1, packageSpec: 'Thùng 12 hộp' },
      { id: 'SC-103', itemCode: 'PRD005', itemName: 'Sữa chua nha đam 100g', itemType: 'PRODUCT', unit: 'Hũ', contractPrice: 7500, leadTimeDays: 2, packageSpec: 'Thùng 48 hũ' },
    ]
  },
  {
    supplierId: 2,
    supplierCode: 'NCC-LOCPHAT',
    name: 'Tổng Kho Trà & Nguyên Liệu Lộc Phát',
    taxCode: '0314892110',
    contactPerson: 'Lê Hoàng Oanh',
    phone: '0938889922',
    email: 'oanh.tra@locphat.vn',
    address: '52 Đường Số 4, P. Bình Hưng Hòa, Q. Bình Tân, TP.HCM',
    paymentTerms: 'NET15',
    currentDebt: 18400000,
    status: 'active',
    supplyCategories: ['INGREDIENT'],
    items: [
      { id: 'SC-201', itemCode: 'ING001', itemName: 'Trà Oolong Rang Lộc Phát', itemType: 'INGREDIENT', unit: 'Kg', contractPrice: 125000, leadTimeDays: 3, packageSpec: 'Bao 10kg' },
      { id: 'SC-202', itemCode: 'ING003', itemName: 'Trân Châu Đen Gia Uy', itemType: 'INGREDIENT', unit: 'Bao', contractPrice: 42000, leadTimeDays: 2, packageSpec: 'Thùng 18 bao' },
      { id: 'SC-203', itemCode: 'ING004', itemName: 'Syrup Đường Đen Hàn Quốc', itemType: 'INGREDIENT', unit: 'Chai', contractPrice: 65000, leadTimeDays: 2, packageSpec: 'Thùng 6 chai' },
    ]
  },
  {
    supplierId: 3,
    supplierCode: 'NCC-PEPSI',
    name: 'Suntory PepsiCo Beverage Việt Nam',
    taxCode: '0300816663',
    contactPerson: 'Phạm Minh Đức',
    phone: '0912445566',
    email: 'duc.pham@pepsico.com.vn',
    address: '88 Đồng Khởi, Quận 1, TP.HCM',
    paymentTerms: 'NET30',
    currentDebt: 12000000,
    status: 'active',
    supplyCategories: ['PRODUCT'],
    items: [
      { id: 'SC-301', itemCode: 'PRD001', itemName: 'Nước Aquafina 500ml', itemType: 'PRODUCT', unit: 'Chai', contractPrice: 4200, leadTimeDays: 1, packageSpec: 'Thùng 24 chai' },
      { id: 'SC-302', itemCode: 'PRD006', itemName: 'Trà Ô Long Tea+ Plus 450ml', itemType: 'PRODUCT', unit: 'Chai', contractPrice: 7800, leadTimeDays: 1, packageSpec: 'Thùng 24 chai' },
    ]
  },
  {
    supplierId: 4,
    supplierCode: 'NCC-BAKERY',
    name: 'Xưởng Bánh Tươi Sài Gòn Artisan',
    taxCode: '0316778901',
    contactPerson: 'Trương Ngọc Lan',
    phone: '0988776655',
    email: 'lan.bakery@artisan.vn',
    address: '142 Nguyễn Thị Thập, Tân Hưng, Quận 7, TP.HCM',
    paymentTerms: 'COD',
    currentDebt: 0,
    status: 'active',
    supplyCategories: ['PRODUCT'],
    items: [
      { id: 'SC-401', itemCode: 'PRD002', itemName: 'Bánh Mousse Cacao', itemType: 'PRODUCT', unit: 'Cái', contractPrice: 18000, leadTimeDays: 1, packageSpec: 'Hộp 6 cái' },
      { id: 'SC-402', itemCode: 'PRD003', itemName: 'Bánh Croissant Bơ Tỏi', itemType: 'PRODUCT', unit: 'Cái', contractPrice: 15000, leadTimeDays: 1, packageSpec: 'Khay 10 cái' },
    ]
  }
]

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<SupplierEntity[]>(initialSuppliers)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterSupplyCategory, setFilterSupplyCategory] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  const [selectedSupplier, setSelectedSupplier] = useState<SupplierEntity | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const [generalForm, setGeneralForm] = useState({
    supplierCode: '',
    name: '',
    taxCode: '',
    contactPerson: '',
    phone: '',
    email: '',
    address: '',
    paymentTerms: 'NET30' as 'COD' | 'NET15' | 'NET30' | 'NET45',
    status: 'active' as 'active' | 'inactive',
  })

  const [newItem, setNewItem] = useState({
    itemCode: '',
    itemName: '',
    itemType: 'INGREDIENT' as SupplyItemType,
    unit: 'Kg',
    contractPrice: 50000,
    leadTimeDays: 2,
    packageSpec: '',
  })

  const totalDebt = suppliers.reduce((acc, s) => acc + s.currentDebt, 0)
  const totalItemsCount = suppliers.reduce((acc, s) => acc + s.items.length, 0)

  const filteredSuppliers = suppliers.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.supplierCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.phone.includes(searchTerm)
    if (filterStatus !== 'all' && s.status !== filterStatus) return false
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
      taxCode: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      paymentTerms: 'NET30',
      status: 'active',
    })
    setSelectedSupplier({
      supplierId: 0,
      supplierCode: '',
      name: '',
      taxCode: '',
      contactPerson: '',
      phone: '',
      email: '',
      address: '',
      paymentTerms: 'NET30',
      currentDebt: 0,
      status: 'active',
      supplyCategories: [],
      items: []
    })
  }

  const handleOpenDetail = (s: SupplierEntity) => {
    setIsCreating(false)
    setGeneralForm({
      supplierCode: s.supplierCode,
      name: s.name,
      taxCode: s.taxCode,
      contactPerson: s.contactPerson,
      phone: s.phone,
      email: s.email,
      address: s.address,
      paymentTerms: s.paymentTerms,
      status: s.status,
    })
    setSelectedSupplier(s)
  }

  const handleSaveGeneral = () => {
    if (!generalForm.name.trim() || !generalForm.phone.trim()) {
      alert('Vui lòng điền tên đối tác và số điện thoại liên hệ!')
      return
    }

    if (isCreating) {
      const newId = suppliers.length > 0 ? Math.max(...suppliers.map(s => s.supplierId)) + 1 : 1
      const created: SupplierEntity = {
        ...selectedSupplier!,
        supplierId: newId,
        ...generalForm,
      }
      setSuppliers([created, ...suppliers])
      setSelectedSupplier(created)
      setIsCreating(false)
      alert('Đã thêm nhà cung cấp mới. Bạn có thể thiết lập mặt hàng ngay bên dưới!')
    } else {
      const updated = {
        ...selectedSupplier!,
        ...generalForm,
      }
      setSuppliers(prev => prev.map(s => s.supplierId === updated.supplierId ? updated : s))
      setSelectedSupplier(updated)
      alert('Đã cập nhật hồ sơ nhà cung cấp!')
    }
  }

  const handleAddItem = () => {
    if (!newItem.itemCode.trim() || !newItem.itemName.trim()) {
      alert('Vui lòng nhập mã và tên mặt hàng!')
      return
    }
    if (!selectedSupplier || isCreating) {
      alert('Vui lòng lưu thông tin chung của nhà cung cấp trước khi gán mặt hàng!')
      return
    }

    const itemToAdd: SupplierProductConfig = {
      id: `SC-${Date.now()}`,
      itemCode: newItem.itemCode.trim().toUpperCase(),
      itemName: newItem.itemName.trim(),
      itemType: newItem.itemType,
      unit: newItem.unit.trim(),
      contractPrice: Number(newItem.contractPrice),
      leadTimeDays: Number(newItem.leadTimeDays),
      packageSpec: newItem.packageSpec.trim() || 'Thùng tiêu chuẩn',
    }

    const updatedItems = [...selectedSupplier.items, itemToAdd]
    const updatedCategories = Array.from(new Set(updatedItems.map(i => i.itemType)))
    const updatedSupplier = {
      ...selectedSupplier,
      items: updatedItems,
      supplyCategories: updatedCategories,
    }

    setSuppliers(prev => prev.map(s => s.supplierId === updatedSupplier.supplierId ? updatedSupplier : s))
    setSelectedSupplier(updatedSupplier)
    setNewItem({
      itemCode: '',
      itemName: '',
      itemType: 'INGREDIENT',
      unit: 'Kg',
      contractPrice: 50000,
      leadTimeDays: 2,
      packageSpec: '',
    })
  }

  const handleRemoveItem = (id: string) => {
    if (!selectedSupplier) return
    const updatedItems = selectedSupplier.items.filter(i => i.id !== id)
    const updatedCategories = Array.from(new Set(updatedItems.map(i => i.itemType)))
    const updatedSupplier = {
      ...selectedSupplier,
      items: updatedItems,
      supplyCategories: updatedCategories,
    }

    setSuppliers(prev => prev.map(s => s.supplierId === updatedSupplier.supplierId ? updatedSupplier : s))
    setSelectedSupplier(updatedSupplier)
  }

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>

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
          <div style={{ fontSize: 12, color: '#059669' }}>{suppliers.filter(s => s.status === 'active').length} đơn vị đang hoạt động</div>
        </div>

        <div style={{ background: '#fffaf5', border: '1px solid #fed7aa', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#c2410c', textTransform: 'uppercase' }}>Tổng công nợ phải trả</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#ea580c', margin: '4px 0 2px' }}>{fmt(totalDebt)}</div>
          <div style={{ fontSize: 12, color: '#9a3412' }}>Dư nợ theo điều khoản gối đầu</div>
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

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Trạng thái:</label>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hợp tác</option>
            <option value="inactive">Tạm ngưng</option>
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
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>NHÀ CUNG CẤP / MÃ SỐ THUẾ</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>LIÊN HỆ & ĐỊA CHỈ</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>PHÂN LOẠI CUNG CẤP</th>
              <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>DANH MỤC HÀNG</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>CÔNG NỢ HIỆN TẠI</th>
              <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>KỲ HẠN</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', width: 120 }}></th>
            </tr>
          </thead>
          <tbody>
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
                    <div style={{ fontSize: 11, color: '#6b7280' }}>MST: {s.taxCode || '—'}</div>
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

                  <td style={{ padding: '12px 16px', textAlign: 'right', fontFamily: 'monospace', fontWeight: 700, color: s.currentDebt > 0 ? '#ea580c' : '#10b981' }}>
                    {fmt(s.currentDebt)}
                  </td>

                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span style={{ fontFamily: 'monospace', fontSize: 11.5, fontWeight: 600, background: '#f8fafc', border: '1px solid #e2e8f0', padding: '2px 6px', borderRadius: 4, color: '#334155' }}>
                      {s.paymentTerms}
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
                  Mã quản lý: <strong style={{ fontFamily: 'monospace' }}>{generalForm.supplierCode}</strong> · Dư nợ hiện tại: <strong style={{ color: '#ea580c' }}>{fmt(selectedSupplier.currentDebt)}</strong>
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
                    onClick={handleSaveGeneral}
                    style={{
                      background: '#00a884', color: '#fff', border: 'none', borderRadius: 6,
                      padding: '6px 14px', fontSize: 12, fontWeight: 600, cursor: 'pointer',
                      boxShadow: '0 1px 3px rgba(0,168,132,0.2)'
                    }}
                  >
                    Lưu thông tin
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
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Mã số thuế</label>
                    <input
                      type="text"
                      value={generalForm.taxCode}
                      onChange={e => setGeneralForm({ ...generalForm, taxCode: e.target.value })}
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
                    <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Kỳ hạn thanh toán</label>
                    <select
                      value={generalForm.paymentTerms}
                      onChange={e => setGeneralForm({ ...generalForm, paymentTerms: e.target.value as any })}
                      style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 4, background: '#fff' }}
                    >
                      <option value="COD">COD (Thanh toán khi nhận)</option>
                      <option value="NET15">NET 15 (15 ngày)</option>
                      <option value="NET30">NET 30 (30 ngày)</option>
                      <option value="NET45">NET 45 (45 ngày)</option>
                    </select>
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

                  {/* Hàng 1: Định danh mặt hàng */}
                  <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr 140px 90px', gap: 10, marginBottom: 10 }}>
                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Mã hàng *</label>
                      <input
                        type="text"
                        placeholder="VD: ING010"
                        value={newItem.itemCode}
                        onChange={e => setNewItem({ ...newItem, itemCode: e.target.value })}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, fontFamily: 'monospace' }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Tên mặt hàng *</label>
                      <input
                        type="text"
                        placeholder="VD: Trà đen Phúc Long, Syrup Đào..."
                        value={newItem.itemName}
                        onChange={e => setNewItem({ ...newItem, itemName: e.target.value })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6 }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Phân loại *</label>
                      <select
                        value={newItem.itemType}
                        onChange={e => setNewItem({ ...newItem, itemType: e.target.value as any })}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff' }}
                      >
                        <option value="INGREDIENT">☕ Nguyên liệu</option>
                        <option value="PRODUCT">🥐 Sản phẩm</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Đơn vị tính</label>
                      <input
                        type="text"
                        placeholder="Kg, Chai..."
                        value={newItem.unit}
                        onChange={e => setNewItem({ ...newItem, unit: e.target.value })}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6 }}
                      />
                    </div>
                  </div>

                  {/* Hàng 2: Giá cả, Đóng gói, Thời gian giao và Nút bấm */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.4fr 120px 140px', gap: 10, alignItems: 'flex-end' }}>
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

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Quy cách đóng gói</label>
                      <input
                        type="text"
                        placeholder="VD: Thùng 12 chai, Bao 25kg..."
                        value={newItem.packageSpec}
                        onChange={e => setNewItem({ ...newItem, packageSpec: e.target.value })}
                        style={{ width: '100%', padding: '7px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6 }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 600, color: '#64748b', display: 'block', marginBottom: 3 }}>Giao hàng (ngày)</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="2"
                        value={newItem.leadTimeDays}
                        onChange={e => setNewItem({ ...newItem, leadTimeDays: Number(e.target.value) })}
                        style={{ width: '100%', padding: '7px 8px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, textAlign: 'center' }}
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
                    Chưa có mặt hàng nào. Thêm mã và tên mặt hàng ở hàng trên để gán vào nhà cung cấp này.
                  </div>
                ) : (
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b' }}>MÃ & TÊN HÀNG</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b' }}>PHÂN LOẠI</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right', color: '#64748b' }}>GIÁ THỎA THUẬN</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b' }}>QUY CÁCH</th>
                        <th style={{ padding: '8px 10px', textAlign: 'center', color: '#64748b' }}>GIAO DỰ KIẾN</th>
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
                            {fmt(item.contractPrice)} <span style={{ fontSize: 11, color: '#64748b', fontWeight: 400 }}>/ {item.unit}</span>
                          </td>

                          <td style={{ padding: '8px 10px', color: '#64748b' }}>{item.packageSpec}</td>

                          <td style={{ padding: '8px 10px', textAlign: 'center', color: '#475569' }}>
                            ~{item.leadTimeDays} ngày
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