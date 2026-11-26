import { useEffect, useMemo, useState } from 'react'
import { branch as branchApi, inventory as inventoryApi } from '../lib/api'
import type { InventoryBatchRecord, InventoryItemType, InventoryStockRecord } from '../lib/api'

function toNumber(value: number | string) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatCurrency(value: number) {
  return `${value.toLocaleString('vi-VN')}₫`
}

function daysUntil(value: string) {
  const expiry = new Date(`${value.slice(0, 10)}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((expiry.getTime() - today.getTime()) / 86400000)
}

type WarehouseActions = {
  onImport?: () => void
  onDisposal?: () => void
  onTransfer?: () => void
}

export default function CentralWarehouse({ onImport, onDisposal, onTransfer }: WarehouseActions = {}) {
  const [branchId, setBranchId] = useState<number | null>(null)
  const [branchName, setBranchName] = useState('')
  const [stock, setStock] = useState<InventoryStockRecord[]>([])
  const [batches, setBatches] = useState<InventoryBatchRecord[]>([])
  const [activeTab, setActiveTab] = useState<'stock' | 'batches'>('stock')
  const [itemType, setItemType] = useState<'all' | InventoryItemType>('all')
  const [batchStatus, setBatchStatus] = useState<'all' | 'expiring' | 'expired'>('all')
  const [search, setSearch] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    const load = async () => {
      setIsLoading(true)
      setError('')
      try {
        const branches = await branchApi.findAll({ type: 'warehouse', status: 'active', limit: 100 })
        const warehouse = branches.data[0]
        if (!warehouse) throw new Error('Không tìm thấy kho trung tâm đang hoạt động.')
        const [stockRecords, batchRecords] = await Promise.all([
          inventoryApi.findStock(warehouse.id),
          inventoryApi.findBatches(warehouse.id),
        ])
        if (!active) return
        setBranchId(warehouse.id)
        setBranchName(warehouse.name)
        setStock(stockRecords)
        setBatches(batchRecords)
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu kho.')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [reloadKey])

  const refresh = async () => {
    if (branchId === null) {
      setReloadKey(value => value + 1)
      return
    }
    setIsLoading(true)
    setError('')
    try {
      const [stockRecords, batchRecords] = await Promise.all([
        inventoryApi.findStock(branchId),
        inventoryApi.findBatches(branchId),
      ])
      setStock(stockRecords)
      setBatches(batchRecords)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được dữ liệu kho.')
    } finally {
      setIsLoading(false)
    }
  }

  const lowStockCount = stock.filter(item => {
    const quantity = toNumber(item.remainingQuantity)
    const minimum = toNumber(item.minThreshold)
    return minimum > 0 && quantity <= minimum
  }).length
  const expiredCount = batches.filter(batch =>
    batch.processingStatus === 'expired'
    || (batch.processingStatus === 'active' && daysUntil(batch.expiryDate) < 0),
  ).length
  const expiringCount = batches.filter(batch =>
    batch.processingStatus === 'active' && daysUntil(batch.expiryDate) >= 0 && daysUntil(batch.expiryDate) <= 7,
  ).length
  const stockValue = stock.reduce((total, item) => total + toNumber(item.inventoryValue), 0)
  const filteredStock = useMemo(() => stock.filter(item => {
    const matchesType = itemType === 'all' || item.itemType === itemType
    const searchText = `${item.itemName} ${item.itemCode} ${item.categoryName}`.toLocaleLowerCase('vi')
    return matchesType && searchText.includes(search.trim().toLocaleLowerCase('vi'))
  }), [stock, itemType, search])

  const filteredBatches = useMemo(() => batches.filter(batch => {
    const matchesType = itemType === 'all' || batch.itemType === itemType
    const searchText = `${batch.itemName} ${batch.batchCode} ${batch.supplierName}`.toLocaleLowerCase('vi')
    const expiryDays = daysUntil(batch.expiryDate)
    const matchesStatus = batchStatus === 'all'
      || (batchStatus === 'expired' && (batch.processingStatus === 'expired' || (batch.processingStatus === 'active' && expiryDays < 0)))
      || (batchStatus === 'expiring' && batch.processingStatus === 'active' && expiryDays >= 0 && expiryDays <= 7)
    return matchesType && matchesStatus && searchText.includes(search.trim().toLocaleLowerCase('vi'))
  }), [batches, itemType, batchStatus, search])

  return (
    <div style={{ padding: '22px 28px', color: '#1f2937', fontFamily: 'system-ui, -apple-system, sans-serif', width: '100%', boxSizing: 'border-box', overflowY: 'auto' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 14, flexWrap: 'wrap', marginBottom: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <h1 style={{ margin: 0, fontSize: 22, color: '#0f172a' }}>Quản lý kho tổng</h1>
            <span style={{ padding: '3px 8px', borderRadius: 999, background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: 11, fontWeight: 700 }}>KHO TRUNG TÂM</span>
          </div>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>{branchName || 'Tồn kho, lô hàng và hạn sử dụng'}</p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={onImport} disabled={!onImport} style={actionButton('#00a884', !onImport)}>+ Nhập kho</button>
          <button onClick={onDisposal} disabled={!onDisposal} style={actionButton('#dc2626', !onDisposal)}>Hủy kho</button>
          <button onClick={onTransfer} disabled={!onTransfer} style={actionButton('#0284c7', !onTransfer)}>Điều chuyển</button>
        </div>
      </header>

      {error && (
        <div role="alert" style={{ marginBottom: 14, padding: '10px 13px', border: '1px solid #fecaca', borderRadius: 7, background: '#fef2f2', color: '#b91c1c', fontSize: 13 }}>
          {error}
          <button onClick={() => void refresh()} style={{ marginLeft: 10, border: 0, background: 'transparent', color: '#991b1b', textDecoration: 'underline', cursor: 'pointer' }}>Tải lại</button>
        </div>
      )}

      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 11, marginBottom: 18 }}>
        <StatCard label="Giá trị tồn kho" value={formatCurrency(stockValue)} color="#00a884" />
        <StatCard label="Mặt hàng dưới định mức" value={`${lowStockCount}`} color={lowStockCount ? '#dc2626' : '#15803d'} />
        <StatCard label="Lô cận hạn (7 ngày)" value={`${expiringCount}`} color={expiringCount ? '#b45309' : '#15803d'} />
        <StatCard label="Lô đã hết hạn" value={`${expiredCount}`} color={expiredCount ? '#dc2626' : '#15803d'} />
      </section>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'end', gap: 10, flexWrap: 'wrap', borderBottom: '1px solid #e2e8f0', marginBottom: 12 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          <TabButton active={activeTab === 'stock'} onClick={() => setActiveTab('stock')}>Tồn kho ({stock.length})</TabButton>
          <TabButton active={activeTab === 'batches'} onClick={() => setActiveTab('batches')}>Lô hàng ({batches.length})</TabButton>
        </div>
        <div style={{ display: 'flex', gap: 8, paddingBottom: 7, flexWrap: 'wrap' }}>
          <select value={itemType} onChange={event => setItemType(event.target.value as 'all' | InventoryItemType)} style={filterStyle}>
            <option value="all">Tất cả loại hàng</option>
            <option value="INGREDIENT">Nguyên liệu</option>
            <option value="PRODUCT">Sản phẩm</option>
          </select>
          {activeTab === 'batches' && (
            <select value={batchStatus} onChange={event => setBatchStatus(event.target.value as typeof batchStatus)} style={filterStyle}>
              <option value="all">Tất cả trạng thái</option>
              <option value="expiring">Cận hạn trong 7 ngày</option>
              <option value="expired">Đã hết hạn</option>
            </select>
          )}
          <input value={search} onChange={event => setSearch(event.target.value)} type="search" placeholder="Tìm mặt hàng, mã lô..." style={{ ...filterStyle, minWidth: 220 }} />
          <button onClick={() => void refresh()} disabled={isLoading} style={{ ...filterStyle, background: '#fff', cursor: 'pointer' }}>Làm mới</button>
        </div>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, overflowX: 'auto' }}>
        {activeTab === 'stock' ? (
          <table style={tableStyle}>
            <thead><tr>
              <Th>Mã / Mặt hàng</Th><Th>Loại</Th><Th>ĐVT</Th><Th right>Tồn khả dụng</Th><Th right>Định mức</Th><Th right>Giá trị tồn</Th><Th>Hạn gần nhất</Th>
            </tr></thead>
            <tbody>
              {filteredStock.map(item => {
                const quantity = toNumber(item.remainingQuantity)
                const minimum = toNumber(item.minThreshold)
                const low = minimum > 0 && quantity <= minimum
                return (
                  <tr key={`${item.itemType}-${item.productId ?? item.ingredientId}`} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={cellStyle}><strong>{item.itemName}</strong><div style={mutedStyle}>{item.itemCode} · {item.categoryName}</div></td>
                    <td style={cellStyle}>{item.itemType === 'INGREDIENT' ? 'Nguyên liệu' : 'Sản phẩm'}</td>
                    <td style={cellStyle}>{item.unit}</td>
                    <td style={{ ...cellStyle, textAlign: 'right', fontWeight: 700, color: low ? '#dc2626' : '#0f172a' }}>{quantity.toLocaleString('vi-VN')} {item.unit}</td>
                    <td style={{ ...cellStyle, textAlign: 'right' }}>{minimum.toLocaleString('vi-VN')} {item.unit}</td>
                    <td style={{ ...cellStyle, textAlign: 'right' }}>{formatCurrency(toNumber(item.inventoryValue))}</td>
                    <td style={cellStyle}>{item.nearestExpiryDate?.slice(0, 10) ?? '—'}</td>
                  </tr>
                )
              })}
              {!isLoading && filteredStock.length === 0 && <EmptyRow colSpan={7}>Không có mặt hàng phù hợp.</EmptyRow>}
              {isLoading && <EmptyRow colSpan={7}>Đang tải tồn kho...</EmptyRow>}
            </tbody>
          </table>
        ) : (
          <table style={tableStyle}>
            <thead><tr>
              <Th>Mã lô</Th><Th>Mặt hàng</Th><Th>Nhà cung cấp</Th><Th right>Tồn / ban đầu</Th><Th right>Đơn giá</Th><Th>Ngày nhập</Th><Th>Hạn dùng</Th><Th>Trạng thái</Th>
            </tr></thead>
            <tbody>
              {filteredBatches.map(batch => {
                const expiryDays = daysUntil(batch.expiryDate)
                const expired = batch.processingStatus === 'expired' || (batch.processingStatus === 'active' && expiryDays < 0)
                const expiring = batch.processingStatus === 'active' && expiryDays >= 0 && expiryDays <= 7
                return (
                  <tr key={batch.batchId} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={{ ...cellStyle, fontWeight: 700 }}>{batch.batchCode}</td>
                    <td style={cellStyle}><strong>{batch.itemName}</strong><div style={mutedStyle}>{batch.itemType === 'INGREDIENT' ? 'Nguyên liệu' : 'Sản phẩm'} · {batch.unit}</div></td>
                    <td style={cellStyle}>{batch.supplierName || '—'}</td>
                    <td style={{ ...cellStyle, textAlign: 'right' }}>{toNumber(batch.remainingQuantity)} / {toNumber(batch.quantity)} {batch.unit}</td>
                    <td style={{ ...cellStyle, textAlign: 'right' }}>{formatCurrency(toNumber(batch.unitCost))}</td>
                    <td style={cellStyle}>{batch.importDate.slice(0, 10)}</td>
                    <td style={cellStyle}>{batch.expiryDate.slice(0, 10)}</td>
                    <td style={cellStyle}>
                      <span style={{ padding: '3px 7px', borderRadius: 5, background: expired ? '#fee2e2' : expiring ? '#fef3c7' : '#f1f5f9', color: expired ? '#b91c1c' : expiring ? '#92400e' : '#475569', fontSize: 11, fontWeight: 700 }}>
                        {expired ? 'Hết hạn' : expiring ? `Còn ${expiryDays} ngày` : batch.processingStatus}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {!isLoading && filteredBatches.length === 0 && <EmptyRow colSpan={8}>Không có lô hàng phù hợp.</EmptyRow>}
              {isLoading && <EmptyRow colSpan={8}>Đang tải lô hàng...</EmptyRow>}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

const filterStyle = { padding: '7px 9px', border: '1px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#334155', fontSize: 12 }
const tableStyle = { width: '100%', minWidth: 850, borderCollapse: 'collapse' as const, fontSize: 12.5 }
const cellStyle = { padding: '10px 12px', color: '#334155', verticalAlign: 'top' as const }
const mutedStyle = { marginTop: 3, color: '#94a3b8', fontSize: 10.5 }

function actionButton(color: string, disabled: boolean) {
  return {
    padding: '9px 13px',
    border: 0,
    borderRadius: 6,
    background: disabled ? '#cbd5e1' : color,
    color: '#fff',
    fontSize: 12.5,
    fontWeight: 700,
    cursor: disabled ? 'not-allowed' : 'pointer',
  }
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ padding: '13px 15px', border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff' }}>
      <div style={{ color: '#64748b', fontSize: 11, fontWeight: 700, textTransform: 'uppercase' }}>{label}</div>
      <div style={{ marginTop: 5, color, fontSize: 21, fontWeight: 800 }}>{value}</div>
    </div>
  )
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} style={{ padding: '10px 13px', border: 0, borderBottom: active ? '2px solid #00a884' : '2px solid transparent', background: 'transparent', color: active ? '#047857' : '#64748b', fontSize: 12.5, fontWeight: active ? 700 : 500, cursor: 'pointer' }}>
      {children}
    </button>
  )
}

function Th({ children, right = false }: { children: React.ReactNode; right?: boolean }) {
  return <th style={{ padding: '10px 12px', textAlign: right ? 'right' : 'left', background: '#f8fafc', color: '#475569', fontWeight: 700, whiteSpace: 'nowrap' }}>{children}</th>
}

function EmptyRow({ colSpan, children }: { colSpan: number; children: React.ReactNode }) {
  return <tr><td colSpan={colSpan} style={{ padding: 28, textAlign: 'center', color: '#64748b' }}>{children}</td></tr>
}
