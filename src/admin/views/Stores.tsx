import { useEffect, useState } from 'react'
import { useToast } from '../components/ToastProvider'
import type { Store } from '../data/mockData'
import { branch } from '../lib/api'

// Schema chuẩn của bảng store / branch
export type StoreFormEntity = {
  storeCode: string
  name: string
  type: 'retail' | 'warehouse'
  address: string
  phone: string
  status: 'active' | 'closed'
}

const defaultForm: StoreFormEntity = {
  storeCode: '',
  name: '',
  type: 'retail',
  address: '',
  phone: '',
  status: 'active',
}

export default function Stores() {
  const showToast = useToast()
  const [list, setList] = useState<Store[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'retail' | 'warehouse'>('all')
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'closed'>('all')

  // Modal thêm / sửa
  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; data: StoreFormEntity; id?: number; originalCode?: string } | null>(null)

  useEffect(() => {
    let active = true
    branch.findAll({ limit: 100 })
      .then(result => {
        if (active) {
          setList(result.data)
          setError('')
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được danh sách cơ sở.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const openAdd = () => {
    setModal({
      mode: 'add',
      data: {
        ...defaultForm,
        storeCode: `CN0${list.length + 1}`,
      }
    })
  }

  const openEdit = (s: Store) => {
    setModal({
      mode: 'edit',
      id: s.id,
      originalCode: s.code,
      data: {
        storeCode: s.code,
        name: s.name,
        type: s.type,
        address: s.address || '',
        phone: s.phone || '',
        status: s.status,
      }
    })
  }

  const closeModal = () => setModal(null)

  const handleSave = async () => {
    if (!modal) return
    const { data, mode, id } = modal

    if (!data.storeCode.trim() || !data.name.trim()) {
      showToast('Vui lòng điền mã cơ sở và tên cơ sở!', 'error')
      return
    }
    if (data.address.trim().length < 5) {
      showToast('Địa chỉ cơ sở phải có ít nhất 5 ký tự.', 'error')
      return
    }
    if (data.phone.trim() && !/^0[235789]\d{8,9}$/.test(data.phone.trim())) {
      showToast('Số điện thoại cơ sở không đúng định dạng.', 'error')
      return
    }

    setError('')
    try {
      const saved = mode === 'add'
        ? await branch.create({ ...data, storeCode: data.storeCode.trim().toUpperCase(), name: data.name.trim() })
        : await branch.updateByCode(modal.originalCode ?? data.storeCode, {
          ...data,
          storeCode: data.storeCode.trim().toUpperCase(),
          name: data.name.trim(),
        })
      setList(prev => mode === 'add'
        ? [saved, ...prev]
        : prev.map(store => store.id === id ? saved : store))
      closeModal()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được cơ sở.')
    }
  }

  const handleToggleStatus = async (id: number) => {
    const store = list.find(item => item.id === id)
    if (!store) return
    setError('')
    try {
      const updated = await branch.updateByCode(store.code, {
        status: store.status === 'active' ? 'closed' : 'active',
      })
      setList(prev => prev.map(item => item.id === id ? updated : item))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không cập nhật được trạng thái cơ sở.')
    }
  }

  // Lọc cơ sở
  const filteredStores = list.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                        s.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        (s.address && s.address.toLowerCase().includes(searchTerm.toLowerCase()))
    if (filterType !== 'all' && s.type !== filterType) return false
    if (filterStatus !== 'all' && s.status !== filterStatus) return false
    return matchSearch
  })

  // Thống kê nhanh
  const totalStores = list.length
  const activeRetailCount = list.filter(s => s.type === 'retail' && s.status === 'active').length
  const warehouseCount = list.filter(s => s.type === 'warehouse').length
  const closedCount = list.filter(s => s.status === 'closed').length

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>
      
      {/* 1. Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>
            Quản lý Điểm Bán & Chi Nhánh (Stores)
          </h1>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
            Quản lý mạng lưới chi nhánh bán lẻ và kho tổng trung tâm theo chuẩn dữ liệu hệ thống
          </p>
        </div>

        {error && <p role="alert" style={{ color: '#b91c1c', margin: '0 0 12px' }}>{error}</p>}

        <button
          onClick={openAdd}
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
            transition: 'opacity 0.15s ease'
          }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.92'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
        >
          <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> Thêm cơ sở mới
        </button>
      </div>

      {/* 2. Hàng chỉ số nhanh */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Cơ sở trực thuộc</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#111827', margin: '4px 0 2px' }}>
            {totalStores} điểm
          </div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>{activeRetailCount} cửa hàng bán lẻ · {warehouseCount} kho tổng</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Tình trạng vận hành</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#111827', margin: '4px 0 2px' }}>
            {activeRetailCount} đang hoạt động
          </div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>{closedCount} cơ sở tạm đóng</div>
        </div>
      </div>

      {/* 3. Thanh tìm kiếm và bộ lọc */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="search"
          placeholder="Tìm tên cơ sở, mã chi nhánh, địa chỉ..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          style={{ width: 280, padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Phân loại cơ sở:</label>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value as any)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả phân loại</option>
            <option value="retail">🏬 Cửa hàng bán lẻ</option>
            <option value="warehouse">📦 Kho tổng trung tâm</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Trạng thái:</label>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value as any)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="closed">Tạm đóng</option>
          </select>
        </div>

        <div style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>
          Đang hiển thị <strong>{filteredStores.length}</strong> cơ sở
        </div>
      </div>

      {/* 4. Bảng danh sách Cơ sở */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 860 }}>
          <thead>
            <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>CƠ SỞ / MÃ ĐỊNH DANH</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>PHÂN LOẠI</th>
              <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>ĐỊA CHỈ & HOTLINE</th>
              <th style={{ padding: '12px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TRẠNG THÁI</th>
              <th style={{ padding: '12px 16px', textAlign: 'right', width: 150 }}></th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Đang tải dữ liệu...</td></tr>}
            {!loading && filteredStores.length === 0 && <tr><td colSpan={5} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Chưa có cơ sở nào.</td></tr>}
            {filteredStores.map(store => (
                <tr key={store.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '12px 16px' }}>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 11.5, color: '#475569', background: '#f1f5f9', padding: '1px 5px', borderRadius: 4 }}>
                      {store.code}
                    </span>
                    <div style={{ fontWeight: 600, color: '#111827', marginTop: 3 }}>{store.name}</div>
                  </td>

                  <td style={{ padding: '12px 16px' }}>
                    {store.type === 'retail' ? (
                      <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 6, background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' }}>
                        🏬 Cửa hàng bán lẻ
                      </span>
                    ) : (
                      <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 8px', borderRadius: 6, background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
                        📦 Kho tổng trung tâm
                      </span>
                    )}
                  </td>

                  <td style={{ padding: '12px 16px' }}>
                    <div style={{ color: '#374151' }}>{store.address || '—'}</div>
                    <div style={{ fontSize: 11.5, color: '#6b7280', marginTop: 1, fontFamily: 'monospace' }}>{store.phone || 'Chưa cấu hình'}</div>
                  </td>

                  <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                    <span style={{
                      fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                      background: store.status === 'active' ? '#ecfdf5' : '#f3f4f6',
                      color: store.status === 'active' ? '#047857' : '#6b7280',
                    }}>
                      {store.status === 'active' ? 'Hoạt động' : 'Tạm đóng'}
                    </span>
                  </td>

                  <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => openEdit(store)}
                        style={{
                          border: '1px solid #d1d5db', background: '#fff', color: '#374151',
                          padding: '4px 8px', borderRadius: 5, fontSize: 12, cursor: 'pointer'
                        }}
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => handleToggleStatus(store.id)}
                        style={{
                          border: `1px solid ${store.status === 'active' ? '#fecaca' : '#bbf7d0'}`,
                          background: '#fff',
                          color: store.status === 'active' ? '#dc2626' : '#16a34a',
                          padding: '4px 8px', borderRadius: 5, fontSize: 12, cursor: 'pointer'
                        }}
                      >
                        {store.status === 'active' ? 'Đóng' : 'Mở lại'}
                      </button>
                    </div>
                  </td>
                </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* =========================================================
          MODAL: THÊM MỚI / CHỈNH SỬA THÔNG TIN CƠ SỞ (SCHEMA STORE)
      ========================================================= */}
      {modal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(2px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16 }}
          onClick={closeModal}
        >
          <div
            style={{
              background: '#fff', borderRadius: 10, width: '100%', maxWidth: 540, maxHeight: '90vh',
              display: 'flex', flexDirection: 'column', boxShadow: '0 24px 64px rgba(0,0,0,0.2)', overflow: 'hidden'
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111827', margin: 0 }}>
                {modal.mode === 'add' ? 'Thêm Điểm Bán / Kho Mới' : `Cập nhật thông tin: ${modal.data.name}`}
              </h2>
              <button onClick={closeModal} style={{ background: 'none', border: 'none', fontSize: 20, color: '#9ca3af', cursor: 'pointer' }}>✕</button>
            </div>

            {/* Thân Modal */}
            <div style={{ padding: '20px', overflowY: 'auto', flex: 1, display: 'grid', gap: 14 }}>
              
              <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Mã cơ sở *</label>
                  <input
                    type="text"
                    value={modal.data.storeCode}
                    onChange={e => setModal({ ...modal, data: { ...modal.data, storeCode: e.target.value } })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, fontFamily: 'monospace', textTransform: 'uppercase' }}
                    placeholder="CN03"
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Tên cơ sở / Chi nhánh *</label>
                  <input
                    type="text"
                    value={modal.data.name}
                    onChange={e => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6 }}
                    placeholder="VD: Nước Ngon – Cơ sở 3 (Bình Thạnh)"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Phân loại cơ sở *</label>
                  <select
                    value={modal.data.type}
                    onChange={e => setModal({ ...modal, data: { ...modal.data, type: e.target.value as any } })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff' }}
                  >
                    <option value="retail">🏬 Cửa hàng bán lẻ</option>
                    <option value="warehouse">📦 Kho tổng trung tâm</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Trạng thái vận hành *</label>
                  <select
                    value={modal.data.status}
                    onChange={e => setModal({ ...modal, data: { ...modal.data, status: e.target.value as any } })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff' }}
                  >
                    <option value="active">Đang hoạt động</option>
                    <option value="closed">Tạm đóng</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Địa chỉ cơ sở</label>
                <input
                  type="text"
                  value={modal.data.address}
                  onChange={e => setModal({ ...modal, data: { ...modal.data, address: e.target.value } })}
                  style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6 }}
                  placeholder="Số nhà, tên đường, phường/xã, quận/huyện..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', display: 'block', marginBottom: 4 }}>Số điện thoại hotline</label>
                  <input
                    type="text"
                    value={modal.data.phone}
                    onChange={e => setModal({ ...modal, data: { ...modal.data, phone: e.target.value } })}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6 }}
                    placeholder="028 38xx xxxx"
                  />
                </div>

              </div>

            </div>

            {/* Footer Modal */}
            <div style={{ padding: '14px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 8, background: '#fafbfc' }}>
              <button
                onClick={closeModal}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 14px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                onClick={handleSave}
                style={{
                  border: 'none',
                  background: 'linear-gradient(135deg, #00a884 0%, #059669 100%)',
                  color: '#fff',
                  padding: '7px 18px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {modal.mode === 'add' ? 'Tạo cơ sở' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}