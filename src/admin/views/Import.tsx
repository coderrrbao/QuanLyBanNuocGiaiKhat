import { useEffect, useMemo, useState } from 'react'
import NumericInput from '../components/NumericInput'
import { useToast } from '../components/ToastProvider'
import { branch as branchApi, ingredient as ingredientApi, inventoryTickets, product as productApi, supplier as supplierApi, supplierItems as supplierItemsApi } from '../lib/api'
import type { Store } from '../data/mockData'
import type { IngredientRecord } from '../lib/api/ingredient'
import type { ProductRecord } from '../lib/api/product'
import type { SupplierRecord } from '../lib/api/supplier'
import type { SupplierItemRecord } from '../lib/api/resource'
import type { ImportBatchInput, ImportTicket } from '../lib/api/inventoryTickets'

type ImportFormRow = {
  batchId?: number
  itemType: 'INGREDIENT' | 'PRODUCT'
  itemId: string
  quantity: string
  unitCost: string
  importDate: string
  manufacturedDate: string
  expiryDate: string
}

function todayDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function toNumber(value: number | string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatCurrency(value: number | string) {
  return `${toNumber(value).toLocaleString('vi-VN')}₫`
}

function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('vi-VN')
}

function newRow(): ImportFormRow {
  return {
    itemType: 'INGREDIENT',
    itemId: '',
    quantity: '',
    unitCost: '',
    importDate: todayDate(),
    manufacturedDate: '',
    expiryDate: '',
  }
}

export default function Import() {
  const showToast = useToast()
  const [branches, setBranches] = useState<Store[]>([])
  const [ingredients, setIngredients] = useState<IngredientRecord[]>([])
  const [products, setProducts] = useState<ProductRecord[]>([])
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>([])
  const [supplierItemRecords, setSupplierItemRecords] = useState<SupplierItemRecord[]>([])
  const [tickets, setTickets] = useState<ImportTicket[]>([])
  const [branchId, setBranchId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [note, setNote] = useState('')
  const [rows, setRows] = useState<ImportFormRow[]>([newRow()])
  const [filterBranch, setFilterBranch] = useState('all')
  const [search, setSearch] = useState('')
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null)
  const [editingTicket, setEditingTicket] = useState<ImportTicket | null>(null)
  const [ticketDetails, setTicketDetails] = useState<Record<number, ImportTicket>>({})
  const [loadingTicketId, setLoadingTicketId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')

  const activeBranches = branches.filter(branch => branch.status === 'active')
  const activeProducts = products.filter(
    product => product.processingStatus === 'active' && product.productType === 'packaged',
  )
  const selectedSupplierItems = supplierId
    ? supplierItemRecords.filter(item => item.supplierId === Number(supplierId))
    : null
  const availableIngredients = selectedSupplierItems
    ? ingredients.filter(ingredient => selectedSupplierItems.some(
      item => item.itemType === 'INGREDIENT' && item.ingredientId === ingredient.ingredientId,
    ))
    : ingredients
  const availableProducts = selectedSupplierItems
    ? activeProducts.filter(product => selectedSupplierItems.some(
      item => item.itemType === 'PRODUCT' && item.productId === product.productId,
    ))
    : activeProducts
  const filteredTickets = useMemo(() => tickets.filter(ticket => {
    const matchesBranch = filterBranch === 'all' || ticket.branchId === Number(filterBranch)
    const query = search.trim().toLocaleLowerCase('vi')
    const matchesSearch = !query || `${ticket.ticketCode} ${ticket.branchName} ${ticket.supplierName}`.toLocaleLowerCase('vi').includes(query)
    return matchesBranch && matchesSearch
  }), [tickets, filterBranch, search])

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const [branchResult, ingredientRecords, productRecords, supplierRecords, supplierItems, importTickets] = await Promise.all([
          branchApi.findAll({ limit: 1000 }),
          ingredientApi.findAll(),
          productApi.findAll(),
          supplierApi.findAll(),
          supplierItemsApi.findAll(),
          inventoryTickets.findImportTickets(),
        ])
        const activeBranchRecords = branchResult.data.filter(branch => branch.status === 'active')
        const defaultBranch = activeBranchRecords.find(branch => branch.type === 'warehouse') ?? activeBranchRecords[0]
        if (!defaultBranch) throw new Error('Không tìm thấy chi nhánh đang hoạt động để nhập kho.')
        if (!active) return
        setBranches(activeBranchRecords)
        setBranchId(String(defaultBranch.id))
        setIngredients(ingredientRecords)
        setProducts(productRecords)
        setSuppliers(supplierRecords)
        setSupplierItemRecords(supplierItems)
        setTickets(importTickets)
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu nhập kho.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  const setRow = (index: number, patch: Partial<ImportFormRow>) => {
    setRows(previous => previous.map((row, rowIndex) => {
      if (rowIndex !== index) return row
      const updated = { ...row, ...patch }
      if (patch.itemType) {
        updated.batchId = undefined
        updated.itemId = ''
        updated.unitCost = ''
      }
      if (patch.itemId !== undefined) {
        if (Number(patch.itemId) !== Number(row.itemId)) updated.batchId = undefined
        const itemId = Number(patch.itemId)
        if (updated.itemType === 'INGREDIENT') {
          const item = ingredients.find(ingredient => ingredient.ingredientId === itemId)
          updated.unitCost = item ? String(toNumber(item.defaultUnitCost)) : ''
        } else {
          updated.unitCost = ''
        }
      }
      return updated
    }))
  }

  const changeSupplier = (nextSupplierId: string) => {
    setSupplierId(nextSupplierId)
    if (!nextSupplierId) return
    const allowedItems = supplierItemRecords.filter(item => item.supplierId === Number(nextSupplierId))
    setRows(previous => previous.map(row => {
      const itemId = Number(row.itemId)
      const isAvailable = allowedItems.some(item => item.itemType === row.itemType && (
        row.itemType === 'INGREDIENT'
          ? item.ingredientId === itemId
          : item.productId === itemId
      ))
      return isAvailable ? row : { ...row, batchId: undefined, itemId: '', unitCost: '' }
    }))
  }

  const totalAmount = rows.reduce((sum, row) => sum + toNumber(row.quantity) * toNumber(row.unitCost), 0)

  const reloadTickets = async () => {
    try {
      setTickets(await inventoryTickets.findImportTickets())
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải lại được danh sách phiếu nhập.')
    }
  }

  const createTicket = async () => {
    const preparedRows: ImportBatchInput[] = []
    for (const [index, row] of rows.entries()) {
      const itemId = Number(row.itemId)
      const quantity = Number(row.quantity)
      const unitCost = Number(row.unitCost)
      const ingredient = row.itemType === 'INGREDIENT'
        ? availableIngredients.find(item => item.ingredientId === itemId)
        : undefined
      const product = row.itemType === 'PRODUCT'
        ? availableProducts.find(item => item.productId === itemId)
        : undefined
      if ((!ingredient && !product) || !row.expiryDate) {
        const message = `Dòng ${index + 1}: chọn mặt hàng hợp lệ và nhập hạn sử dụng.`
        setError(message)
        showToast(message, 'error')
        return
      }
      if (!Number.isFinite(quantity) || quantity <= 0 || !row.unitCost.trim() || !Number.isFinite(unitCost) || unitCost < 0) {
        const message = `Dòng ${index + 1}: số lượng phải lớn hơn 0 và đơn giá không được âm.`
        setError(message)
        showToast(message, 'error')
        return
      }
      if (row.manufacturedDate && row.expiryDate && row.manufacturedDate >= row.expiryDate) {
        const message = `Dòng ${index + 1}: ngày sản xuất phải nhỏ hơn hạn sử dụng.`
        setError(message)
        showToast(message, 'error')
        return
      }
      if (row.importDate && row.manufacturedDate && row.manufacturedDate > row.importDate) {
        const message = `Dòng ${index + 1}: ngày sản xuất không được sau ngày nhập.`
        setError(message)
        showToast(message, 'error')
        return
      }
      if (row.importDate && row.expiryDate && row.expiryDate <= row.importDate) {
        const message = `Dòng ${index + 1}: hạn sử dụng phải sau ngày nhập.`
        setError(message)
        showToast(message, 'error')
        return
      }
      preparedRows.push({
        ...(row.batchId ? { batchId: row.batchId } : {}),
        itemType: row.itemType,
        ...(ingredient ? { ingredientId: ingredient.ingredientId } : {}),
        ...(product ? { productId: product.productId } : {}),
        quantity,
        unitCost,
        ...(row.importDate ? { importDate: row.importDate } : {}),
        ...(row.manufacturedDate ? { manufacturedDate: row.manufacturedDate } : {}),
        expiryDate: row.expiryDate,
      })
    }
    if (!branchId) {
      setError('Chọn chi nhánh nhập kho.')
      return
    }

    setIsSaving(true)
    setError('')
    try {
      const input = {
        branchId: Number(branchId),
        ...(supplierId ? { supplierId: Number(supplierId) } : {}),
        note: note.trim(),
        batches: preparedRows,
      }
      const ticket = editingTicket
        ? await inventoryTickets.updateImportTicket(editingTicket.ticketId, input)
        : await inventoryTickets.createImportTicket(input)
      setEditingTicket(null)
      setRows([newRow()])
      setNote('')
      setSupplierId('')
      await reloadTickets()
      showToast(editingTicket ? `Đã cập nhật phiếu nhập ${ticket.ticketCode}.` : `Đã tạo phiếu nhập ${ticket.ticketCode}.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tạo được phiếu nhập kho.')
    } finally {
      setIsSaving(false)
    }
  }

  const editTicket = async (ticket: ImportTicket) => {
    setIsSaving(true)
    setError('')
    try {
      const detail = await inventoryTickets.getImportTicket(ticket.ticketId)
      if (!detail.batches?.length) throw new Error('Phiếu nhập không có lô hàng để chỉnh sửa.')
      setEditingTicket(detail)
      setBranchId(String(detail.branchId))
      setSupplierId(detail.supplierId ? String(detail.supplierId) : '')
      setNote(detail.note ?? '')
      setRows(detail.batches.map(batch => ({
        batchId: batch.batchId,
        itemType: batch.itemType,
        itemId: String(batch.itemType === 'INGREDIENT' ? batch.ingredientId : batch.productId),
        quantity: String(batch.quantity),
        unitCost: String(batch.unitCost),
        importDate: batch.importDate?.slice(0, 10) ?? todayDate(),
        manufacturedDate: batch.manufacturedDate?.slice(0, 10) ?? '',
        expiryDate: batch.expiryDate.slice(0, 10),
      })))
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được phiếu để chỉnh sửa.')
    } finally {
      setIsSaving(false)
    }
  }

  const cancelTicket = async (ticket: ImportTicket) => {
    if (!window.confirm(`Hủy phiếu nhập ${ticket.ticketCode}? Chỉ thực hiện được khi các lô chưa bị sử dụng.`)) return
    setIsSaving(true)
    setError('')
    try {
      const cancelled = await inventoryTickets.cancelImportTicket(ticket.ticketId)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: cancelled }))
      await reloadTickets()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không hủy được phiếu nhập.')
    } finally {
      setIsSaving(false)
    }
  }

  const cancelEdit = () => {
    setEditingTicket(null)
    setRows([newRow()])
    setSupplierId('')
    setNote('')
  }

  const toggleTicket = async (ticket: ImportTicket) => {
    if (expandedTicketId === ticket.ticketId) {
      setExpandedTicketId(null)
      return
    }
    setExpandedTicketId(ticket.ticketId)
    if (ticketDetails[ticket.ticketId]) return
    setLoadingTicketId(ticket.ticketId)
    setError('')
    try {
      const detail = await inventoryTickets.getImportTicket(ticket.ticketId)
      setTicketDetails(previous => ({ ...previous, [ticket.ticketId]: detail }))
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết phiếu nhập.')
    } finally {
      setLoadingTicketId(null)
    }
  }

  return (
    <div style={{ padding: '22px 28px', width: '100%', boxSizing: 'border-box', overflowY: 'auto', color: '#1f2937' }}>
      <header style={{ marginBottom: 18 }}>
        <h1 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>Nhập kho từ nhà cung cấp</h1>
        <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>Tạo phiếu nhập và lô tồn kho theo đúng mặt hàng, số lượng, đơn giá và hạn sử dụng.</p>
      </header>

      {error && <ErrorBanner message={error} onClose={() => setError('')} />}

      <section style={{ marginBottom: 20, padding: 18, background: '#fff', border: '1px solid #e2e8f0', borderRadius: 9 }}>
        <h2 style={{ margin: '0 0 14px', fontSize: 16 }}>{editingTicket ? `Chỉnh sửa ${editingTicket.ticketCode}` : 'Thông tin phiếu nhập'}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 14 }}>
          <label style={labelStyle}>Chi nhánh nhập *
            <select value={branchId} onChange={event => setBranchId(event.target.value)} disabled={Boolean(editingTicket)} style={inputStyle}>
              {activeBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.code} · {branch.name}</option>)}
            </select>
          </label>
          <label style={labelStyle}>Nhà cung cấp
            <select value={supplierId} onChange={event => changeSupplier(event.target.value)} style={inputStyle}>
              <option value="">Không chọn</option>
              {suppliers.map(supplier => <option key={supplier.supplierId} value={supplier.supplierId}>{supplier.supplierCode} · {supplier.supplierName}</option>)}
            </select>
          </label>
          {supplierId && selectedSupplierItems?.length === 0 && (
            <p role="status" style={{ margin: 0, alignSelf: 'center', color: '#b45309', fontSize: 12 }}>
              Nhà cung cấp chưa được khai báo mặt hàng. Hãy bổ sung tại mục Nhà cung cấp.
            </p>
          )}
          <label style={labelStyle}>Ghi chú
            <input value={note} onChange={event => setNote(event.target.value)} placeholder="Ghi chú phiếu nhập" style={inputStyle} />
          </label>
        </div>

        <div style={{ overflowX: 'auto', border: '1px solid #e2e8f0', borderRadius: 7 }}>
          <table style={{ width: '100%', minWidth: 1050, borderCollapse: 'collapse', fontSize: 12 }}>
            <thead><tr style={{ background: '#f8fafc', color: '#475569', textAlign: 'left' }}>
              <th style={thStyle}>Loại hàng</th><th style={thStyle}>Mặt hàng</th><th style={thStyle}>Số lượng</th><th style={thStyle}>Đơn giá</th><th style={thStyle}>Ngày nhập</th><th style={thStyle}>Ngày sản xuất</th><th style={thStyle}>Hạn sử dụng *</th><th style={thStyle}></th>
            </tr></thead>
            <tbody>
              {rows.map((row, index) => {
                return (
                  <tr key={index} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={tdStyle}>
                      <select value={row.itemType} onChange={event => setRow(index, { itemType: event.target.value as ImportFormRow['itemType'] })} style={compactInput}>
                        <option value="INGREDIENT">Nguyên liệu</option><option value="PRODUCT">Sản phẩm</option>
                      </select>
                    </td>
                    <td style={tdStyle}>
                      <select value={row.itemId} onChange={event => setRow(index, { itemId: event.target.value })} style={{ ...compactInput, minWidth: 210 }}>
                        <option value="">Chọn mặt hàng</option>
                        {row.itemType === 'INGREDIENT'
                          ? availableIngredients.map(item => <option key={item.ingredientId} value={item.ingredientId}>{item.ingredientCode} · {item.ingredientName}</option>)
                          : availableProducts.map(item => <option key={item.productId} value={item.productId}>{item.productCode} · {item.productName}</option>)}
                      </select>
                    </td>
                    <td style={tdStyle}><NumericInput min="1" value={row.quantity} onChange={event => setRow(index, { quantity: event.target.value })} style={{ ...compactInput, width: 100 }} /></td>
                    <td style={tdStyle}><NumericInput min="0" value={row.unitCost} onChange={event => setRow(index, { unitCost: event.target.value })} style={{ ...compactInput, width: 120 }} /></td>
                    <td style={tdStyle}><input type="date" aria-label={`Ngày nhập dòng ${index + 1}`} value={row.importDate} onChange={event => {
                      const importDate = event.target.value
                      setRow(index, { importDate })
                      if (importDate && row.expiryDate && row.expiryDate <= importDate) showToast(`Dòng ${index + 1}: hạn sử dụng phải sau ngày nhập.`, 'error')
                    }} style={compactInput} /></td>
                    <td style={tdStyle}><input type="date" aria-label={`Ngày sản xuất dòng ${index + 1}`} value={row.manufacturedDate} onChange={event => {
                      const manufacturedDate = event.target.value
                      setRow(index, { manufacturedDate })
                      if (manufacturedDate && row.importDate && manufacturedDate > row.importDate) showToast(`Dòng ${index + 1}: ngày sản xuất không được sau ngày nhập.`, 'error')
                      if (manufacturedDate && row.expiryDate && manufacturedDate >= row.expiryDate) showToast(`Dòng ${index + 1}: ngày sản xuất phải nhỏ hơn hạn sử dụng.`, 'error')
                    }} style={compactInput} /></td>
                    <td style={tdStyle}><input type="date" aria-label={`Hạn sử dụng dòng ${index + 1}`} value={row.expiryDate} onChange={event => {
                      const expiryDate = event.target.value
                      setRow(index, { expiryDate })
                      if (expiryDate && row.manufacturedDate && expiryDate <= row.manufacturedDate) showToast(`Dòng ${index + 1}: hạn sử dụng phải sau ngày sản xuất.`, 'error')
                      if (expiryDate && row.importDate && expiryDate <= row.importDate) showToast(`Dòng ${index + 1}: hạn sử dụng phải sau ngày nhập.`, 'error')
                    }} style={compactInput} /></td>
                    <td style={tdStyle}><button onClick={() => setRows(previous => previous.length > 1 ? previous.filter((_, rowIndex) => rowIndex !== index) : previous)} disabled={rows.length === 1} style={{ border: 0, background: 'transparent', color: '#dc2626', cursor: 'pointer' }}>Xóa</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 13 }}>
          <button onClick={() => setRows(previous => [...previous, newRow()])} style={secondaryButton}>+ Thêm lô hàng</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <strong style={{ color: '#334155' }}>Tổng tiền: {formatCurrency(totalAmount)}</strong>
            {editingTicket && <button onClick={cancelEdit} disabled={isSaving} style={secondaryButton}>Bỏ chỉnh sửa</button>}
            <button onClick={() => void createTicket()} disabled={isLoading || isSaving} style={primaryButton}>{isSaving ? 'Đang lưu...' : editingTicket ? 'Lưu thay đổi' : 'Tạo phiếu nhập'}</button>
          </div>
        </div>
      </section>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
          <h2 style={{ margin: 0, fontSize: 16 }}>Lịch sử phiếu nhập</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <select value={filterBranch} onChange={event => setFilterBranch(event.target.value)} style={inputStyle}>
              <option value="all">Tất cả chi nhánh</option>
              {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
            <input value={search} onChange={event => setSearch(event.target.value)} placeholder="Tìm mã phiếu, NCC..." style={inputStyle} />
          </div>
        </div>
        {isLoading ? <div style={emptyStyle}>Đang tải phiếu nhập...</div> : filteredTickets.length === 0 ? <div style={emptyStyle}>Chưa có phiếu nhập phù hợp.</div> : (
          <div style={{ display: 'grid', gap: 8 }}>
            {filteredTickets.map(ticket => {
              const details = ticketDetails[ticket.ticketId]
              return (
                <article key={ticket.ticketId} style={cardStyle}>
                  <button onClick={() => void toggleTicket(ticket)} style={ticketHeaderStyle}>
                    <span>
                      <strong>{ticket.ticketCode}</strong>
                      {ticket.isOpeningStock && <span style={{ marginLeft: 8, padding: '2px 6px', borderRadius: 4, background: '#fef3c7', color: '#92400e', fontSize: 10, fontWeight: 700 }}>Tồn đầu kỳ</span>}
                      <span style={{ marginLeft: 9, color: '#64748b', fontWeight: 400 }}>{ticket.branchName} · {formatDateTime(ticket.importTime)}</span>
                    </span>
                    <span style={{ display: 'flex', gap: 12, color: '#475569' }}><span>{ticket.supplierName}</span><strong>{formatCurrency(ticket.totalAmount)}</strong></span>
                  </button>
                  {ticket.processingStatus === 'completed' && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '0 14px 10px' }}>
                      <button onClick={() => void editTicket(ticket)} disabled={isSaving} style={secondaryButton}>Chỉnh sửa</button>
                      <button onClick={() => void cancelTicket(ticket)} disabled={isSaving} style={{ ...secondaryButton, borderColor: '#fecaca', color: '#b91c1c' }}>Hủy phiếu</button>
                    </div>
                  )}
                  {expandedTicketId === ticket.ticketId && (
                    <div style={{ padding: '0 14px 13px', borderTop: '1px solid #f1f5f9' }}>
                      {loadingTicketId === ticket.ticketId ? <div style={{ paddingTop: 12, color: '#64748b' }}>Đang tải chi tiết...</div> : (
                        <>
                          {ticket.note && <p style={{ margin: '10px 0', color: '#64748b', fontSize: 12 }}>{ticket.note}</p>}
                          <div style={{ display: 'grid', gap: 6, paddingTop: 10 }}>
                            {(details?.batches ?? []).map(batch => (
                              <div key={batch.batchId} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: 14, alignItems: 'center', fontSize: 12 }}>
                                <span><strong>{batch.itemName}</strong><span style={{ color: '#94a3b8' }}> · {batch.batchCode}</span></span>
                                <span>{toNumber(batch.quantity)} {batch.unit}</span>
                                <span>{formatCurrency(batch.unitCost)}</span>
                                <span>HSD {batch.expiryDate.slice(0, 10)}</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

const labelStyle = { display: 'grid', gap: 5, color: '#475569', fontSize: 12, fontWeight: 700 }
const inputStyle = { padding: '8px 9px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', fontSize: 12, color: '#334155' }
const compactInput = { padding: '7px 8px', border: '1px solid #cbd5e1', borderRadius: 5, background: '#fff', fontSize: 11.5 }
const thStyle = { padding: '9px 10px', whiteSpace: 'nowrap' as const }
const tdStyle = { padding: '7px 8px', verticalAlign: 'middle' as const }
const primaryButton = { padding: '8px 13px', border: 0, borderRadius: 6, background: '#00a884', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }
const secondaryButton = { padding: '8px 12px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#334155', fontSize: 12, fontWeight: 600, cursor: 'pointer' }
const emptyStyle = { padding: 28, textAlign: 'center' as const, color: '#64748b', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8 }
const cardStyle = { border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff', overflow: 'hidden' }
const ticketHeaderStyle = { width: '100%', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' as const, border: 0, padding: '13px 14px', background: '#fff', textAlign: 'left' as const, fontSize: 12.5, cursor: 'pointer' }

function ErrorBanner({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div role="alert" style={{ marginBottom: 14, padding: '10px 13px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>
      {message}
      <button onClick={onClose} style={{ float: 'right', border: 0, background: 'transparent', color: '#991b1b', cursor: 'pointer' }}>Đóng</button>
    </div>
  )
}
