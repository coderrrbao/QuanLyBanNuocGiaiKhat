import { useEffect, useMemo, useState } from 'react'
import { employee, inventory } from '../lib/api'
import type { CounterStockRecord, WarehouseStockRecord } from '../lib/api/inventory'

interface Props {
  onBack: () => void
}

function quantity(value: number | string) {
  return Number(value).toLocaleString('vi-VN')
}

function dateLabel(value: string | null) {
  return value ? new Date(value).toLocaleDateString('vi-VN') : '—'
}

export default function InventoryView({ onBack }: Props) {
  const [counterItems, setCounterItems] = useState<CounterStockRecord[]>([])
  const [warehouseItems, setWarehouseItems] = useState<WarehouseStockRecord[]>([])
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState('')
  const [exportQuantity, setExportQuantity] = useState('1')
  const [showReceive, setShowReceive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')

  const loadInventory = async () => {
    setLoading(true)
    try {
      const [counterStock, warehouseStock] = await Promise.all([
        inventory.findAll(),
        inventory.findWarehouseStock(),
      ])
      setCounterItems(counterStock)
      setWarehouseItems(warehouseStock)
      setApiError('')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Không tải được tồn kho quầy.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadInventory()
  }, [])

  const branchName = employee.getSession()?.employee.branchName ?? 'Chi nhánh'
  const availableItems = useMemo(
    () => warehouseItems.filter(item => Number(item.remainingQuantity) > 0),
    [warehouseItems],
  )
  const filteredItems = counterItems.filter(item =>
    item.itemName.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
  )
  const selectedStockItem = availableItems.find(item =>
    `${item.itemType}:${item.productId ?? item.ingredientId}` === selectedItem,
  )
  const totalQuantity = counterItems.reduce((sum, item) => sum + Number(item.remainingQuantity), 0)
  const inventoryValue = counterItems.reduce((sum, item) => sum + Number(item.inventoryValue), 0)

  const receiveToCounter = async () => {
    if (!selectedStockItem) {
      setApiError('Chọn mặt hàng còn tồn ở kho chi nhánh.')
      return
    }
    const parsedQuantity = Number(exportQuantity)
    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      setApiError('Số lượng nhận phải lớn hơn 0.')
      return
    }

    try {
      setSubmitting(true)
      await inventory.exportToCounter({
        itemType: selectedStockItem.itemType,
        itemId: selectedStockItem.productId ?? selectedStockItem.ingredientId!,
        quantity: parsedQuantity,
      })
      setShowReceive(false)
      setSelectedItem('')
      setExportQuantity('1')
      await loadInventory()
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Không thể nhận hàng vào kho quầy.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      <header className="px-6 py-4 flex items-center gap-4 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
          ←
        </button>
        <div>
          <h1 className="font-black text-xl">📦 Kho quầy</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>{branchName} · Tồn theo lô và hạn sử dụng</p>
        </div>
        <div className="flex-1" />
        <button onClick={() => setShowReceive(true)}
          className="px-4 py-2.5 rounded-xl text-sm font-bold"
          style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none' }}>
          + Nhận hàng từ kho chi nhánh
        </button>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
        {apiError && (
          <p role="alert" className="text-sm font-semibold" style={{ color: '#F87171' }}>{apiError}</p>
        )}

        <div className="grid grid-cols-2 gap-4 shrink-0">
          {[
            { label: 'Mặt hàng tại quầy', value: counterItems.length.toLocaleString('vi-VN'), icon: '📦' },
            { label: 'Tổng số lượng', value: quantity(totalQuantity), icon: '▣' },
          ].map(card => (
            <div key={card.label} className="rounded-2xl p-4 flex items-center gap-4"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <span className="text-2xl">{card.icon}</span>
              <div>
                <p className="text-xs" style={{ color: '#64748B' }}>{card.label}</p>
                <p className="font-black text-xl">{card.value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <input value={search} onChange={event => setSearch(event.target.value)}
            placeholder="Tìm hàng hóa tại quầy..."
            className="w-80 px-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            Giá trị tồn: {inventoryValue.toLocaleString('vi-VN')}đ
          </p>
        </div>

        <div className="flex-1 overflow-auto rounded-2xl"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Mặt hàng', 'Loại', 'Tồn khả dụng', 'Lô đang có', 'Hạn gần nhất'].map(title => (
                  <th key={title} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-widest"
                    style={{ color: '#64748B' }}>{title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredItems.map(item => (
                <tr key={`${item.itemType}:${item.productId ?? item.ingredientId}`}
                  style={{ borderBottom: '1px solid var(--border)' }}>
                  <td className="px-4 py-3 font-bold">{item.itemName}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: '#94A3B8' }}>
                    {item.itemType === 'PRODUCT' ? 'Sản phẩm' : 'Nguyên liệu'}
                  </td>
                  <td className="px-4 py-3 font-mono-data font-bold" style={{ color: '#10B981' }}>
                    {quantity(item.remainingQuantity)} {item.unit}
                  </td>
                  <td className="px-4 py-3 font-mono-data">{item.activeBatchCount}</td>
                  <td className="px-4 py-3 text-xs" style={{ color: '#94A3B8' }}>
                    {dateLabel(item.nearestExpiryDate)}
                  </td>
                </tr>
              ))}
              {!loading && filteredItems.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm" style={{ color: '#64748B' }}>
                    {counterItems.length ? 'Không có mặt hàng khớp tìm kiếm.' : 'Kho quầy hiện chưa có tồn.'}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm" style={{ color: '#64748B' }}>
                    Đang tải tồn kho...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showReceive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)' }}>
          <div className="w-[460px] rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-black text-lg">Nhận hàng vào kho quầy</h2>
                <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>Xuất theo lô FEFO từ kho chi nhánh.</p>
              </div>
              <button onClick={() => setShowReceive(false)} style={{ color: '#94A3B8' }}>✕</button>
            </div>
            <label className="text-xs font-bold" style={{ color: '#94A3B8' }}>
              Mặt hàng
              <select value={selectedItem} onChange={event => setSelectedItem(event.target.value)}
                className="w-full mt-2 px-4 py-3 rounded-xl text-sm outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                <option value="">Chọn mặt hàng</option>
                {availableItems.map(item => {
                  const key = `${item.itemType}:${item.productId ?? item.ingredientId}`
                  return (
                    <option key={key} value={key}>
                      {item.itemName} · còn {quantity(item.remainingQuantity)} {item.unit}
                    </option>
                  )
                })}
              </select>
            </label>
            <label className="text-xs font-bold" style={{ color: '#94A3B8' }}>
              Số lượng thực nhận
              <input type="number" min="0.01" step="0.01" value={exportQuantity}
                onChange={event => setExportQuantity(event.target.value)}
                className="w-full mt-2 px-4 py-3 rounded-xl text-sm outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
            </label>
            {selectedStockItem && (
              <p className="text-xs" style={{ color: '#94A3B8' }}>
                Tồn kho chi nhánh còn {quantity(selectedStockItem.remainingQuantity)} {selectedStockItem.unit}.
              </p>
            )}
            <div className="flex gap-3">
              <button onClick={() => setShowReceive(false)}
                className="flex-1 py-3 rounded-xl text-sm font-bold"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
                Hủy
              </button>
              <button onClick={receiveToCounter} disabled={submitting || !selectedStockItem}
                className="flex-1 py-3 rounded-xl text-sm font-black"
                style={{ background: '#10B981', color: '#062b1e', border: 'none', opacity: submitting || !selectedStockItem ? 0.55 : 1 }}>
                {submitting ? 'Đang ghi nhận...' : 'Xác nhận nhận hàng'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
