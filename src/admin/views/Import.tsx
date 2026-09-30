import { useState } from 'react'
import { ingredients, suppliers, stores } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

const packagedProducts = [
  { productId: 101, productName: 'Trân châu đen (đóng gói)', unit: 'gói', defaultCost: 45000 },
  { productId: 102, productName: 'Thạch cà phê hộp', unit: 'khay', defaultCost: 65000 },
  { productId: 103, productName: 'Trà đào lon 330ml', unit: 'lon', defaultCost: 18000 },
]

export type InventoryBatchRow = {
  itemType: 'INGREDIENT' | 'PRODUCT' | ''
  ingredientId: number | null
  productId: number | null
  quantity: string
  unit: string
  unitCost: string
  expiryDate: string
}

export type ImportHistoryItem = {
  ticketId: number
  ticketCode: string
  branchName: string
  supplierName: string
  importTime: string
  confirmedByName: string
  vatInvoiceNumber: string
  vatInvoiceSeries: string
  vatRate: number
  subtotalBeforeTax: number
  vatAmount: number
  totalAmount: number
  processingStatus: 'completed' | 'pending' | 'cancelled'
  cancelReason?: string
  cancelledAt?: string
  note?: string
  batches: {
    batchCode: string
    itemName: string
    itemType: 'INGREDIENT' | 'PRODUCT'
    quantity: number
    unit: string
    unitCost: number
    expiryDate: string
  }[]
}

const mockImportHistory: ImportHistoryItem[] = [
  {
    ticketId: 41,
    ticketCode: 'IMP000041',
    branchName: 'Kho Tổng Trung Tâm',
    supplierName: 'HTX Nông sản Việt',
    importTime: '2026-08-08 09:15',
    confirmedByName: 'Trần Thị Kho',
    vatInvoiceNumber: 'HD-002918',
    vatInvoiceSeries: '1C26TBB',
    vatRate: 8,
    subtotalBeforeTax: 2638889,
    vatAmount: 211111,
    totalAmount: 2850000,
    processingStatus: 'completed',
    note: 'Hàng nguyên kiện, đầy đủ hóa đơn GTGT điện tử',
    batches: [
      { batchCode: 'LOT0000101', itemName: 'Cam tươi', itemType: 'INGREDIENT', quantity: 50, unit: 'kg', unitCost: 25000, expiryDate: '2026-08-20' },
      { batchCode: 'LOT0000102', itemName: 'Bơ sáp', itemType: 'INGREDIENT', quantity: 20, unit: 'kg', unitCost: 60000, expiryDate: '2026-08-16' },
      { batchCode: 'LOT0000103', itemName: 'Đường cát', itemType: 'INGREDIENT', quantity: 22, unit: 'kg', unitCost: 18000, expiryDate: '2027-02-01' },
    ],
  },
  {
    ticketId: 40,
    ticketCode: 'IMP000040',
    branchName: 'Kho Tổng Trung Tâm',
    supplierName: 'Kamereo',
    importTime: '2026-08-06 14:30',
    confirmedByName: 'Trần Thị Kho',
    vatInvoiceNumber: 'KAM-882190',
    vatInvoiceSeries: '1C26TBB',
    vatRate: 8,
    subtotalBeforeTax: 1425926,
    vatAmount: 114074,
    totalAmount: 1540000,
    processingStatus: 'completed',
    note: 'Giao ca chiều, bảo quản kho mát',
    batches: [
      { batchCode: 'LOT0000095', itemName: 'Sữa tươi thanh trùng', itemType: 'INGREDIENT', quantity: 40, unit: 'hộp', unitCost: 35648, expiryDate: '2026-08-15' },
    ],
  },
]

export default function Import() {
  const [historyList, setHistoryList] = useState<ImportHistoryItem[]>(mockImportHistory)
  const [targetBranchId, setTargetBranchId] = useState<number>(1)
  const [selectedSupplierId, setSelectedSupplierId] = useState<string>('')
  const [importDateTime, setImportDateTime] = useState('2026-09-05T09:00')
  const [confirmedByName, setConfirmedByName] = useState('Trần Thị Kho')
  const [ticketNote, setTicketNote] = useState('')

  // Thông tin Thuế VAT
  const [hasVat, setHasVat] = useState(true)
  const [vatRate, setVatRate] = useState<number>(8)
  const [vatInvoiceNumber, setVatInvoiceNumber] = useState('')
  const [vatInvoiceSeries, setVatInvoiceSeries] = useState('1C26TBB')

  // Chi tiết phiếu xem modal
  const [selectedDetailTicket, setSelectedDetailTicket] = useState<ImportHistoryItem | null>(null)
  
  // Trạng thái mở form xác nhận hủy bên trong modal chi tiết
  const [isConfirmingCancelInModal, setIsConfirmingCancelInModal] = useState(false)
  const [cancelReasonInput, setCancelReasonInput] = useState('Nhập nhầm số lượng / đơn giá')

  // Danh sách dòng nhập hàng
  const [batches, setBatches] = useState<InventoryBatchRow[]>([
    {
      itemType: 'INGREDIENT',
      ingredientId: null,
      productId: null,
      quantity: '',
      unit: '',
      unitCost: '',
      expiryDate: '',
    }
  ])

  const [filterSupplierId, setFilterSupplierId] = useState('all')

  const addBatchRow = () => {
    setBatches(prev => [
      ...prev,
      {
        itemType: 'INGREDIENT',
        ingredientId: null,
        productId: null,
        quantity: '',
        unit: '',
        unitCost: '',
        expiryDate: '',
      }
    ])
  }

  const removeBatchRow = (index: number) => {
    if (batches.length > 1) {
      setBatches(prev => prev.filter((_, idx) => idx !== index))
    }
  }

  const updateBatch = (index: number, patch: Partial<InventoryBatchRow>) => {
    setBatches(prev => prev.map((item, idx) => {
      if (idx !== index) return item
      const updated = { ...item, ...patch }

      if (patch.itemType !== undefined) {
        updated.ingredientId = null
        updated.productId = null
        updated.unit = ''
        updated.unitCost = ''
      }

      if (patch.ingredientId) {
        const ing = ingredients.find(x => x.id === patch.ingredientId)
        if (ing) {
          updated.unit = ing.unit || 'kg'
          // @ts-ignore
          updated.unitCost = String(ing.defaultUnitCost ?? ing.costPrice ?? 0)
        }
      }

      if (patch.productId) {
        const prod = packagedProducts.find(x => x.productId === patch.productId)
        if (prod) {
          updated.unit = prod.unit
          updated.unitCost = String(prod.defaultCost)
        }
      }

      return updated
    }))
  }

  const calculateBatchTotal = (row: InventoryBatchRow) => {
    const q = parseFloat(row.quantity || '0')
    const c = parseFloat(row.unitCost || '0')
    return isNaN(q) || isNaN(c) ? 0 : q * c
  }

  const subtotalBeforeTax = batches.reduce((sum, b) => sum + calculateBatchTotal(b), 0)
  const vatAmount = hasVat ? Math.round(subtotalBeforeTax * (vatRate / 100)) : 0
  const grandTotalAmount = subtotalBeforeTax + vatAmount

  // Xử lý tạo phiếu nhập
  const handleCreateImport = () => {
    if (subtotalBeforeTax <= 0) {
      alert('Vui lòng nhập số lượng và đơn giá hợp lệ cho các mặt hàng.')
      return
    }

    const newTicketId = historyList.length > 0 ? Math.max(...historyList.map(h => h.ticketId)) + 1 : 1
    const selectedSupplier = suppliers.find(s => s.id === Number(selectedSupplierId))
    const selectedStore = stores.find(s => s.id === targetBranchId)

    const newTicket: ImportHistoryItem = {
      ticketId: newTicketId,
      ticketCode: `IMP${String(newTicketId).padStart(6, '0')}`,
      branchName: targetBranchId === 1 ? 'Kho Tổng Trung Tâm' : (selectedStore?.name || 'Chi nhánh'),
      supplierName: selectedSupplier?.name || 'NCC Tự do',
      importTime: importDateTime.replace('T', ' '),
      confirmedByName: confirmedByName,
      vatInvoiceNumber: vatInvoiceNumber || 'CHUA-XUAT-HD',
      vatInvoiceSeries: vatInvoiceSeries,
      vatRate: hasVat ? vatRate : 0,
      subtotalBeforeTax: subtotalBeforeTax,
      vatAmount: vatAmount,
      totalAmount: grandTotalAmount,
      processingStatus: 'completed',
      note: ticketNote,
      batches: batches.map((b, idx) => {
        let itemName = 'Mặt hàng'
        if (b.itemType === 'INGREDIENT') {
          itemName = ingredients.find(x => x.id === b.ingredientId)?.name || 'Nguyên liệu'
        } else {
          itemName = packagedProducts.find(x => x.productId === b.productId)?.productName || 'Sản phẩm'
        }
        return {
          batchCode: `LOT${String(newTicketId * 100 + idx + 1).padStart(7, '0')}`,
          itemName: itemName,
          itemType: b.itemType as 'INGREDIENT' | 'PRODUCT',
          quantity: parseFloat(b.quantity || '0'),
          unit: b.unit || 'đv',
          unitCost: parseFloat(b.unitCost || '0'),
          expiryDate: b.expiryDate || '2027-01-01',
        }
      }),
    }

    setHistoryList([newTicket, ...historyList])
    alert(`Đã lưu phiếu nhập kho ${newTicket.ticketCode}!`)

    // Reset Form
    setBatches([{
      itemType: 'INGREDIENT',
      ingredientId: null,
      productId: null,
      quantity: '',
      unit: '',
      unitCost: '',
      expiryDate: '',
    }])
    setVatInvoiceNumber('')
    setTicketNote('')
  }

  // Mở modal chi tiết
  const handleOpenDetail = (h: ImportHistoryItem) => {
    setSelectedDetailTicket(h)
    setIsConfirmingCancelInModal(false)
    setCancelReasonInput('Nhập nhầm số lượng / đơn giá')
  }

  // Thực hiện hủy phiếu ngay trong modal chi tiết
  const handleExecuteCancelInsideDetail = () => {
    if (!selectedDetailTicket) return

    const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ')
    const updated: ImportHistoryItem = {
      ...selectedDetailTicket,
      processingStatus: 'cancelled',
      cancelReason: cancelReasonInput,
      cancelledAt: nowStr,
    }

    setHistoryList(prev => prev.map(t => t.ticketId === updated.ticketId ? updated : t))
    setSelectedDetailTicket(updated)
    setIsConfirmingCancelInModal(false)
  }

  const filteredHistory = historyList.filter(h => {
    if (filterSupplierId !== 'all' && h.supplierName !== filterSupplierId) return false
    return true
  })

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>
      
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>Nhập kho từ Nhà Cung Cấp</h1>
        <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>Lập phiếu nhập hàng, quản lý hóa đơn GTGT đầu vào và tự động sinh lô date</p>
      </div>

      {/* 1. Thông tin phiếu nhập & Hóa đơn GTGT */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '18px 20px', marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 14 }}>Thông tin phiếu & Hóa đơn VAT</div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14, marginBottom: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Kho tiếp nhận</label>
            <select
              value={targetBranchId}
              onChange={e => setTargetBranchId(Number(e.target.value))}
              style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value={1}>Kho Tổng Trung Tâm</option>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Nhà cung cấp</label>
            <select
              value={selectedSupplierId}
              onChange={e => setSelectedSupplierId(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value="">— Chọn nhà cung cấp —</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Thời gian nhập</label>
            <input
              type="datetime-local"
              value={importDateTime}
              onChange={e => setImportDateTime(e.target.value)}
              style={{ width: '100%', padding: '6px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Thủ kho tiếp nhận</label>
            <select
              value={confirmedByName}
              onChange={e => setConfirmedByName(e.target.value)}
              style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value="Trần Thị Kho">Trần Thị Kho</option>
              <option value="Bùi Thanh Tùng">Bùi Thanh Tùng</option>
              <option value="Nguyễn Văn Chủ">Nguyễn Văn Chủ</option>
            </select>
          </div>
        </div>

        {/* Khối quản lý Hóa đơn GTGT đầu vào */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 6, padding: '12px 16px', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <label style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={hasVat}
                onChange={e => setHasVat(e.target.checked)}
                style={{ width: 16, height: 16, accentColor: '#00a884' }}
              />
              Hàng có hóa đơn GTGT khấu trừ (Hóa đơn đỏ)
            </label>
          </div>

          {hasVat && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>Thuế suất VAT (%)</label>
                <select
                  value={vatRate}
                  onChange={e => setVatRate(Number(e.target.value))}
                  style={{ width: '100%', padding: '6px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff' }}
                >
                  <option value={8}>8% (Nghị quyết giảm thuế)</option>
                  <option value={10}>10% (Thuế suất chuẩn)</option>
                  <option value={5}>5% (Nông sản sơ chế)</option>
                  <option value={0}>0% (Không chịu thuế)</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>Số hóa đơn VAT</label>
                <input
                  type="text"
                  placeholder="VD: 0012948"
                  value={vatInvoiceNumber}
                  onChange={e => setVatInvoiceNumber(e.target.value)}
                  style={{ width: '100%', padding: '6px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, color: '#64748b', marginBottom: 4 }}>Ký hiệu mẫu số (Series)</label>
                <input
                  type="text"
                  placeholder="VD: 1C26TBB"
                  value={vatInvoiceSeries}
                  onChange={e => setVatInvoiceSeries(e.target.value)}
                  style={{ width: '100%', padding: '6px 10px', fontSize: 12.5, border: '1px solid #cbd5e1', borderRadius: 6, outline: 'none' }}
                />
              </div>
            </div>
          )}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>Ghi chú phiếu nhập</label>
          <input
            type="text"
            value={ticketNote}
            onChange={e => setTicketNote(e.target.value)}
            placeholder="Ghi chú tình trạng kiện hàng, biên bản bàn giao..."
            style={{ width: '100%', padding: '6px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
          />
        </div>
      </div>

      {/* 2. Bảng nhập hàng hóa (Đã ẩn cột mã - hệ thống tự sinh) */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden', marginBottom: 24 }}>
        <div style={{ padding: '12px 18px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>
              Danh sách hàng hóa nhập ({batches.length} mặt hàng)
            </div>
            <div style={{ fontSize: 11.5, color: '#9ca3af' }}>Mã lô sẽ được hệ thống sinh tự động sau khi bấm lưu kho</div>
          </div>
          <button
            onClick={addBatchRow}
            style={{
              background: '#00a884', color: '#fff', border: 'none', borderRadius: 6,
              padding: '6px 14px', fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
            }}
          >
            + Thêm mặt hàng
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 860 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', width: 140 }}>Phân loại</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', minWidth: 240 }}>Mặt hàng</th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', width: 110 }}>Số lượng</th>
                <th style={{ padding: '10px 16px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', width: 70 }}>ĐVT</th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', width: 140 }}>Đơn giá (chưa VAT)</th>
                <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', width: 140 }}>Hạn sử dụng</th>
                <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', width: 140 }}>Thành tiền</th>
                <th style={{ padding: '10px 16px', width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {batches.map((row, i) => {
                const total = calculateBatchTotal(row)
                return (
                  <tr key={i} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '8px 16px' }}>
                      <select
                        value={row.itemType}
                        onChange={e => updateBatch(i, { itemType: e.target.value as InventoryBatchRow['itemType'] })}
                        style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                      >
                        <option value="INGREDIENT">Nguyên liệu</option>
                        <option value="PRODUCT">Sản phẩm lon/hộp</option>
                      </select>
                    </td>

                    <td style={{ padding: '8px 16px' }}>
                      <select
                        value={row.itemType === 'INGREDIENT' ? (row.ingredientId ?? '') : (row.productId ?? '')}
                        onChange={e => {
                          const val = e.target.value ? Number(e.target.value) : null
                          if (row.itemType === 'INGREDIENT') {
                            updateBatch(i, { ingredientId: val, productId: null })
                          } else {
                            updateBatch(i, { productId: val, ingredientId: null })
                          }
                        }}
                        style={{ width: '100%', padding: '6px 8px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                      >
                        <option value="">— Chọn mặt hàng —</option>
                        {row.itemType === 'INGREDIENT' && ingredients.map(ing => (
                          <option key={ing.id} value={ing.id}>{ing.name}</option>
                        ))}
                        {row.itemType === 'PRODUCT' && packagedProducts.map(prd => (
                          <option key={prd.productId} value={prd.productId}>{prd.productName}</option>
                        ))}
                      </select>
                    </td>

                    <td style={{ padding: '8px 16px' }}>
                      <input
                        type="number"
                        min="0"
                        value={row.quantity}
                        onChange={e => updateBatch(i, { quantity: e.target.value })}
                        placeholder="0"
                        style={{ width: '100%', padding: '6px 8px', textAlign: 'right', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                      />
                    </td>

                    <td style={{ padding: '8px 16px', textAlign: 'center', color: '#6b7280', fontSize: 12.5 }}>
                      {row.unit || '—'}
                    </td>

                    <td style={{ padding: '8px 16px' }}>
                      <input
                        type="number"
                        min="0"
                        value={row.unitCost}
                        onChange={e => updateBatch(i, { unitCost: e.target.value })}
                        placeholder="0"
                        style={{ width: '100%', padding: '6px 8px', textAlign: 'right', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                      />
                    </td>

                    <td style={{ padding: '8px 16px' }}>
                      <input
                        type="date"
                        value={row.expiryDate}
                        onChange={e => updateBatch(i, { expiryDate: e.target.value })}
                        style={{ width: '100%', padding: '5px 6px', fontSize: 12, border: '1px solid #d1d5db', borderRadius: 4, outline: 'none' }}
                      />
                    </td>

                    <td style={{ padding: '8px 16px', textAlign: 'right', fontWeight: 600, color: total > 0 ? '#111827' : '#9ca3af' }}>
                      {total > 0 ? fmt(total) : '0₫'}
                    </td>

                    <td style={{ padding: '8px 16px', textAlign: 'center' }}>
                      <button
                        onClick={() => removeBatchRow(i)}
                        style={{ border: 'none', background: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: 14 }}
                        title="Xóa dòng"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {/* Chân bảng: Bóc tách Thuế & Tổng tiền thanh toán */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, background: '#fafbfc' }}>
          <button
            onClick={addBatchRow}
            style={{
              border: '1px dashed #00a884', background: '#f0fdf9', color: '#00a884',
              padding: '6px 14px', borderRadius: 6, fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
            }}
          >
            + Thêm dòng mặt hàng
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <div style={{ textAlign: 'right', fontSize: 12.5, color: '#4b5563', lineHeight: 1.5 }}>
              <div>Tiền hàng trước thuế: <strong style={{ color: '#111827' }}>{fmt(subtotalBeforeTax)}</strong></div>
              <div>Thuế VAT ({hasVat ? `${vatRate}%` : '0%'}): <strong style={{ color: '#dc2626' }}>+{fmt(vatAmount)}</strong></div>
              <div style={{ fontSize: 14, marginTop: 2 }}>
                Tổng thanh toán NCC: <span style={{ fontSize: 17, fontWeight: 700, color: '#00a884', marginLeft: 4 }}>{fmt(grandTotalAmount)}</span>
              </div>
            </div>

            <button
              onClick={handleCreateImport}
              style={{
                border: 'none', background: '#00a884', color: '#fff', padding: '9px 22px',
                borderRadius: 6, fontSize: 13.5, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Xác nhận Nhập kho
            </button>
          </div>
        </div>
      </div>

      {/* 3. Danh sách phiếu nhập gần đây (Chỉ còn nút Chi tiết) */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Lịch sử phiếu nhập & Hóa đơn GTGT</div>
          
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              value={filterSupplierId}
              onChange={e => setFilterSupplierId(e.target.value)}
              style={{ padding: '5px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none', background: '#fff' }}
            >
              <option value="all">Tất cả NCC</option>
              {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, minWidth: 900 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>MÃ PHIẾU</th>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>NGÀY NHẬP</th>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>HÓA ĐƠN VAT</th>
                <th style={{ padding: '12px 18px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>NHÀ CUNG CẤP</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TIỀN CHƯA THUẾ</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>THUẾ VAT</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TỔNG TIỀN</th>
                <th style={{ padding: '12px 18px', textAlign: 'center', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>TRẠNG THÁI</th>
                <th style={{ padding: '12px 18px', textAlign: 'right', width: 90 }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.map((h, idx) => (
                <tr 
                  key={idx} 
                  onClick={() => handleOpenDetail(h)}
                  style={{ borderBottom: '1px solid #f3f4f6', opacity: h.processingStatus === 'cancelled' ? 0.6 : 1, cursor: 'pointer' }}
                >
                  <td style={{ padding: '12px 18px', color: '#111827', fontWeight: 600, fontFamily: 'monospace' }}>
                    {h.ticketCode}
                  </td>
                  <td style={{ padding: '12px 18px', color: '#6b7280' }}>
                    {h.importTime}
                  </td>
                  <td style={{ padding: '12px 18px' }}>
                    <div style={{ fontSize: 12.5, fontWeight: 500, color: '#111827' }}>{h.vatInvoiceNumber}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af' }}>Series: {h.vatInvoiceSeries}</div>
                  </td>
                  <td style={{ padding: '12px 18px', fontWeight: 500, color: '#111827' }}>
                    {h.supplierName}
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'right', color: '#4b5563' }}>
                    {fmt(h.subtotalBeforeTax)}
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'right', color: h.processingStatus === 'cancelled' ? '#9ca3af' : '#dc2626' }}>
                    +{fmt(h.vatAmount)}
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'right', fontWeight: 700, color: h.processingStatus === 'cancelled' ? '#9ca3af' : '#00a884' }}>
                    {fmt(h.totalAmount)}
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'center' }}>
                    {h.processingStatus === 'completed' && (
                      <span style={{ background: '#ecfdf5', color: '#047857', padding: '3px 8px', borderRadius: 4, fontSize: 12, fontWeight: 500 }}>
                        Hoàn tất
                      </span>
                    )}
                    {h.processingStatus === 'pending' && (
                      <span style={{ background: '#fffbeb', color: '#b45309', padding: '3px 8px', borderRadius: 4, fontSize: 12, fontWeight: 500 }}>
                        Chờ duyệt
                      </span>
                    )}
                    {h.processingStatus === 'cancelled' && (
                      <span style={{ background: '#fef2f2', color: '#b91c1c', padding: '3px 8px', borderRadius: 4, fontSize: 12, fontWeight: 500 }}>
                        Đã hủy
                      </span>
                    )}
                  </td>
                  <td style={{ padding: '12px 18px', textAlign: 'right' }}>
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleOpenDetail(h)
                      }}
                      style={{
                        border: '1px solid #d1d5db', background: '#fff', color: '#374151',
                        padding: '4px 10px', borderRadius: 4, fontSize: 12, cursor: 'pointer',
                      }}
                    >
                      Chi tiết
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================
          MODAL XEM CHI TIẾT & HỦY TRỰC TIẾP TRONG CHI TIẾT
      ========================================================= */}
      {selectedDetailTicket && (
        <div
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0, 0, 0, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16,
          }}
          onClick={() => setSelectedDetailTicket(null)}
        >
          <div
            style={{
              background: '#fff', borderRadius: 8, width: '100%', maxWidth: 780, maxHeight: '90vh',
              overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#111827', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>Chi tiết phiếu nhập: {selectedDetailTicket.ticketCode}</span>
                  {selectedDetailTicket.processingStatus === 'cancelled' && (
                    <span style={{ fontSize: 11, background: '#fef2f2', color: '#b91c1c', padding: '2px 8px', borderRadius: 4, fontWeight: 600 }}>
                      ĐÃ HỦY
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
                  {selectedDetailTicket.branchName} · {selectedDetailTicket.importTime}
                </div>
              </div>
              <button
                onClick={() => setSelectedDetailTicket(null)}
                style={{ border: 'none', background: 'none', fontSize: 18, color: '#9ca3af', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {/* Banner hiển thị nếu phiếu đã bị hủy */}
            {selectedDetailTicket.processingStatus === 'cancelled' && (
              <div style={{ padding: '10px 20px', background: '#fef2f2', borderBottom: '1px solid #fee2e2', color: '#991b1b', fontSize: 12.5 }}>
                🚨 <strong>Phiếu đã bị hủy</strong> vào lúc {selectedDetailTicket.cancelledAt} · Lý do: <em>{selectedDetailTicket.cancelReason}</em>. Toàn bộ tiền hàng và thuế VAT đầu vào của phiếu này đã bị loại bỏ khỏi hệ thống kế toán.
              </div>
            )}

            {/* Thống kê tài chính & Thuế VAT */}
            <div style={{ padding: '14px 20px', background: '#fafbfc', borderBottom: '1px solid #e5e7eb', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, fontSize: 12.5 }}>
              <div>
                <span style={{ color: '#6b7280' }}>Nhà cung cấp:</span>
                <div style={{ fontWeight: 600, color: '#111827', marginTop: 2 }}>{selectedDetailTicket.supplierName}</div>
              </div>
              <div>
                <span style={{ color: '#6b7280' }}>Số HĐ đỏ (VAT):</span>
                <div style={{ fontWeight: 600, color: '#111827', marginTop: 2 }}>{selectedDetailTicket.vatInvoiceNumber}</div>
              </div>
              <div>
                <span style={{ color: '#6b7280' }}>Tiền chưa thuế:</span>
                <div style={{ fontWeight: 600, color: '#111827', marginTop: 2 }}>{fmt(selectedDetailTicket.subtotalBeforeTax)}</div>
              </div>
              <div>
                <span style={{ color: '#6b7280' }}>Thuế VAT ({selectedDetailTicket.vatRate}%):</span>
                <div style={{ fontWeight: 600, color: selectedDetailTicket.processingStatus === 'cancelled' ? '#9ca3af' : '#dc2626', marginTop: 2 }}>
                  +{fmt(selectedDetailTicket.vatAmount)}
                </div>
              </div>
              <div>
                <span style={{ color: '#6b7280' }}>Tổng thanh toán:</span>
                <div style={{ fontWeight: 700, color: selectedDetailTicket.processingStatus === 'cancelled' ? '#9ca3af' : '#00a884', fontSize: 14, marginTop: 2 }}>
                  {fmt(selectedDetailTicket.totalAmount)}
                </div>
              </div>
            </div>

            {selectedDetailTicket.note && (
              <div style={{ padding: '10px 20px', fontSize: 12, color: '#4b5563', background: '#fff', borderBottom: '1px solid #f3f4f6' }}>
                <strong>Ghi chú:</strong> {selectedDetailTicket.note}
              </div>
            )}

            {/* Danh sách các lô hàng (Hiện mã lô LOT tự sinh) */}
            <div style={{ overflowY: 'auto', padding: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 10 }}>
                Danh sách các lô hàng nhập kho (`inventoryBatch`)
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e5e7eb', background: '#f9fafb' }}>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: '#6b7280' }}>MÃ LÔ TỰ SINH</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: '#6b7280' }}>MẶT HÀNG</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280' }}>SỐ LƯỢNG</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280' }}>GIÁ VỐN LƯU KHO</th>
                    <th style={{ padding: '8px 12px', textAlign: 'left', color: '#6b7280' }}>HẠN SỬ DỤNG</th>
                    <th style={{ padding: '8px 12px', textAlign: 'right', color: '#6b7280' }}>THÀNH TIỀN</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedDetailTicket.batches.map((b, bIdx) => (
                    <tr key={bIdx} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '10px 12px', color: '#00a884', fontFamily: 'monospace', fontWeight: 600 }}>
                        {b.batchCode}
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: 500, color: '#111827' }}>
                        {b.itemName}
                        <span style={{ fontSize: 11, color: '#9ca3af', marginLeft: 6 }}>({b.itemType})</span>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        {b.quantity} {b.unit}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        {fmt(b.unitCost)}
                      </td>
                      <td style={{ padding: '10px 12px', color: '#6b7280' }}>
                        {b.expiryDate}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 600, color: '#111827' }}>
                        {fmt(b.quantity * b.unitCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Form xác nhận hủy được mở NGAY TRONG CHI TIẾT */}
              {isConfirmingCancelInModal && (
                <div style={{ marginTop: 20, background: '#fff5f5', border: '1.5px solid #fecaca', borderRadius: 8, padding: 16 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#b91c1c', marginBottom: 6 }}>
                    ⚠️ Bạn có chắc chắn muốn hủy phiếu nhập {selectedDetailTicket.ticketCode}?
                  </div>
                  <div style={{ fontSize: 12.5, color: '#7f1d1d', marginBottom: 12 }}>
                    Phiếu sẽ không thể khôi phục sau khi hủy. Tiền thuế VAT đầu vào ({fmt(selectedDetailTicket.vatAmount)}) sẽ bị hủy khấu trừ.
                  </div>

                  <label style={{ display: 'block', fontSize: 12, color: '#374151', fontWeight: 600, marginBottom: 4 }}>
                    Chọn lý do hủy phiếu:
                  </label>
                  <select
                    value={cancelReasonInput}
                    onChange={e => setCancelReasonInput(e.target.value)}
                    style={{ width: '100%', padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none', marginBottom: 8 }}
                  >
                    <option value="Nhập nhầm số lượng / đơn giá">Nhập nhầm số lượng / đơn giá</option>
                    <option value="Sai thông tin số hóa đơn VAT đỏ">Sai thông tin số hóa đơn VAT đỏ</option>
                    <option value="Hàng bị lỗi / Trả hàng cho NCC">Hàng bị lỗi / Trả hàng cho NCC</option>
                    <option value="Tạo trùng phiếu nhập">Tạo trùng phiếu nhập</option>
                    <option value="Khác">Lý do khác...</option>
                  </select>

                  {cancelReasonInput === 'Khác' && (
                    <input
                      type="text"
                      placeholder="Ghi rõ lý do hủy..."
                      onChange={e => setCancelReasonInput(e.target.value)}
                      style={{ width: '100%', padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none', marginBottom: 8 }}
                    />
                  )}

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                    <button
                      onClick={() => setIsConfirmingCancelInModal(false)}
                      style={{ border: '1px solid #d1d5db', background: '#fff', padding: '5px 12px', borderRadius: 4, fontSize: 12, cursor: 'pointer' }}
                    >
                      Bỏ qua
                    </button>
                    <button
                      onClick={handleExecuteCancelInsideDetail}
                      style={{ border: 'none', background: '#dc2626', color: '#fff', padding: '5px 14px', borderRadius: 4, fontSize: 12, fontWeight: 600, cursor: 'pointer' }}
                    >
                      Xác nhận hủy phiếu
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Modal: Có nút HỦY PHIẾU NÀY */}
            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fafbfc' }}>
              <div>
                {selectedDetailTicket.processingStatus !== 'cancelled' && !isConfirmingCancelInModal && (
                  <button
                    onClick={() => setIsConfirmingCancelInModal(true)}
                    style={{
                      border: '1px solid #fecaca', background: '#fff', color: '#dc2626',
                      padding: '6px 14px', borderRadius: 6, fontSize: 12.5, fontWeight: 500, cursor: 'pointer',
                    }}
                  >
                    Hủy phiếu này
                  </button>
                )}
              </div>

              <button
                onClick={() => setSelectedDetailTicket(null)}
                style={{
                  border: '1px solid #d1d5db', background: '#fff', color: '#374151',
                  padding: '6px 16px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer',
                }}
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