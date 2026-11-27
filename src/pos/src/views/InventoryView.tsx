import { useEffect, useMemo, useState } from 'react'
import { employee, inventory, semiProduct } from '../lib/api'
import type { CounterStockRecord } from '../lib/api/inventory'
import type { SemiProductBatch } from '../lib/api/semiProduct'
import { useToast } from '../components/ToastProvider'

interface Props {
  onBack: () => void
}

type InventoryTab = 'counter' | 'semiProducts'

const semiProductStatusLabels: Record<SemiProductBatch['status'], string> = {
  ACTIVE: 'Còn hạn',
  DEPLETED: 'Đã dùng hết',
  EXPIRED: 'Hết hạn',
  DISPOSED: 'Đã hủy / hao hụt',
}

function quantity(value: number | string) {
  return Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

function dateLabel(value: string | null) {
  return value ? new Date(value).toLocaleDateString('vi-VN') : '—'
}

function dateTimeLabel(value: string) {
  return new Date(value).toLocaleString('vi-VN')
}

export default function InventoryView({ onBack }: Props) {
  const showToast = useToast()
  const [counterItems, setCounterItems] = useState<CounterStockRecord[]>([])
  const [semiProductBatches, setSemiProductBatches] = useState<SemiProductBatch[]>([])
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<InventoryTab>('counter')
  const [loading, setLoading] = useState(true)
  const [semiProductsLoading, setSemiProductsLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [semiProductsError, setSemiProductsError] = useState('')

  const loadInventory = async () => {
    setLoading(true)
    try {
      setCounterItems(await inventory.findAll())
      setApiError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không tải được tồn kho quầy.'
      setApiError(message)
      showToast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  const loadSemiProducts = async () => {
    setSemiProductsLoading(true)
    try {
      setSemiProductBatches(await semiProduct.findAll())
      setSemiProductsError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không tải được tồn bán thành phẩm.'
      setSemiProductsError(message)
      showToast(message, 'error')
    } finally {
      setSemiProductsLoading(false)
    }
  }

  useEffect(() => {
    void loadInventory()
  }, [])

  const branchName = employee.getSession()?.employee.branchName ?? 'Chi nhánh'
  const filteredItems = useMemo(() => counterItems.filter(item =>
    item.itemName.toLocaleLowerCase('vi').includes(search.trim().toLocaleLowerCase('vi')),
  ), [counterItems, search])
  const filteredSemiProductBatches = useMemo(() => semiProductBatches.filter(batch =>
    `${batch.semiProductName} ${batch.batchCode}`.toLocaleLowerCase('vi')
      .includes(search.trim().toLocaleLowerCase('vi')),
  ), [semiProductBatches, search])
  const totalQuantity = counterItems.reduce((sum, item) => sum + Number(item.remainingQuantity), 0)
  const inventoryValue = counterItems.reduce((sum, item) => sum + Number(item.inventoryValue), 0)
  const activeSemiProductBatches = semiProductBatches.filter(batch =>
    batch.status === 'ACTIVE' && Number(batch.remainingQuantity) > 0
      && new Date(batch.expiresAt).getTime() > Date.now(),
  )
  const semiProductTypes = new Set(activeSemiProductBatches.map(batch => batch.semiProductId)).size
  const currentLoading = activeTab === 'counter' ? loading : semiProductsLoading
  const currentError = activeTab === 'counter' ? apiError : semiProductsError

  const changeTab = (tab: InventoryTab) => {
    setActiveTab(tab)
    setSearch('')
    if (tab === 'semiProducts') void loadSemiProducts()
  }

  const refresh = () => {
    if (activeTab === 'counter') void loadInventory()
    else void loadSemiProducts()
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
        <button onClick={refresh} disabled={currentLoading}
          className="rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#CBD5E1' }}>
          Làm mới
        </button>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
        <div className="flex shrink-0 gap-2" role="tablist" aria-label="Loại tồn kho">
          <button type="button" role="tab" aria-selected={activeTab === 'counter'}
            onClick={() => changeTab('counter')}
            className="rounded-xl px-4 py-2.5 text-sm font-bold"
            style={{
              background: activeTab === 'counter' ? '#0F766E' : 'var(--card)',
              border: '1px solid var(--border)',
              color: activeTab === 'counter' ? '#F0FDFA' : '#94A3B8',
            }}>
            Nguyên liệu & sản phẩm
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'semiProducts'}
            onClick={() => changeTab('semiProducts')}
            className="rounded-xl px-4 py-2.5 text-sm font-bold"
            style={{
              background: activeTab === 'semiProducts' ? '#0F766E' : 'var(--card)',
              border: '1px solid var(--border)',
              color: activeTab === 'semiProducts' ? '#F0FDFA' : '#94A3B8',
            }}>
            Bán thành phẩm
          </button>
        </div>

        {currentError && (
          <p role="alert" className="text-sm font-semibold" style={{ color: '#F87171' }}>{currentError}</p>
        )}

        {activeTab === 'counter' ? (
          <>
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
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 shrink-0">
              {[
                { label: 'Loại BTP còn hạn', value: semiProductTypes.toLocaleString('vi-VN'), icon: '🧋' },
                { label: 'Mẻ còn tồn', value: activeSemiProductBatches.length.toLocaleString('vi-VN'), icon: '♨' },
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
                placeholder="Tìm bán thành phẩm hoặc mã mẻ..."
                className="w-80 px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              <p className="text-xs" style={{ color: '#94A3B8' }}>
                Đang hiển thị cả mẻ đã dùng hết, hết hạn hoặc đã hủy
              </p>
            </div>
            <div className="flex-1 overflow-auto rounded-2xl"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Bán thành phẩm', 'Mã mẻ', 'Tồn còn lại', 'Đã nấu', 'Hạn sử dụng', 'Trạng thái'].map(title => (
                      <th key={title} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-widest"
                        style={{ color: '#64748B' }}>{title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredSemiProductBatches.map(batch => (
                    <tr key={batch.batchId} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="px-4 py-3 font-bold">{batch.semiProductName}</td>
                      <td className="px-4 py-3 font-mono-data text-xs">{batch.batchCode}</td>
                      <td className="px-4 py-3 font-mono-data font-bold"
                        style={{ color: batch.status === 'ACTIVE' ? '#10B981' : '#94A3B8' }}>
                        {quantity(batch.remainingQuantity)} {batch.outputUnit}
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: '#94A3B8' }}>
                        {dateTimeLabel(batch.cookedAt)}
                      </td>
                      <td className="px-4 py-3 text-xs" style={{ color: '#94A3B8' }}>
                        {dateTimeLabel(batch.expiresAt)}
                      </td>
                      <td className="px-4 py-3 text-xs font-bold"
                        style={{ color: batch.status === 'ACTIVE' ? '#10B981' : '#94A3B8' }}>
                        {semiProductStatusLabels[batch.status]}
                      </td>
                    </tr>
                  ))}
                  {!semiProductsLoading && filteredSemiProductBatches.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm" style={{ color: '#64748B' }}>
                        {semiProductBatches.length
                          ? 'Không có mẻ bán thành phẩm khớp tìm kiếm.'
                          : 'Chưa có mẻ bán thành phẩm tại chi nhánh.'}
                      </td>
                    </tr>
                  )}
                  {semiProductsLoading && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-sm" style={{ color: '#64748B' }}>
                        Đang tải bán thành phẩm...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
