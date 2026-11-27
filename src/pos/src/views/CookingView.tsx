import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  semiProduct,
  type SemiProductBatch,
  type SemiProductBatchDetails,
  type SemiProductCatalogItem,
} from '../lib/api'
import { useToast } from '../components/ToastProvider'

interface Props { onBack: () => void }

type BatchAction = { batch: SemiProductBatch; disposition: 'CANCEL' | 'WASTE' } | null

const statusLabels: Record<SemiProductBatch['status'], string> = {
  ACTIVE: 'Còn hạn',
  DEPLETED: 'Đã dùng hết',
  EXPIRED: 'Hết hạn',
  DISPOSED: 'Đã hủy / hao hụt',
}

function amount(value: number | string) {
  return Number(value).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
}

function dateTime(value: string) {
  return new Date(value).toLocaleString('vi-VN')
}

function isUnexpired(batch: SemiProductBatch) {
  return batch.status === 'ACTIVE' && new Date(batch.expiresAt).getTime() > Date.now()
}

export default function CookingView({ onBack }: Props) {
  const showToast = useToast()
  const [catalog, setCatalog] = useState<SemiProductCatalogItem[]>([])
  const [batches, setBatches] = useState<SemiProductBatch[]>([])
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null)
  const [batchCount, setBatchCount] = useState('1')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedBatch, setSelectedBatch] = useState<SemiProductBatchDetails | null>(null)
  const [editingBatch, setEditingBatch] = useState<SemiProductBatch | null>(null)
  const [editCount, setEditCount] = useState('')
  const [editNote, setEditNote] = useState('')
  const [remainingBatch, setRemainingBatch] = useState<SemiProductBatch | null>(null)
  const [remainingQuantity, setRemainingQuantity] = useState('')
  const [remainingReason, setRemainingReason] = useState('')
  const [batchAction, setBatchAction] = useState<BatchAction>(null)
  const [actionReason, setActionReason] = useState('')

  const reload = useCallback(async () => {
    const [catalogRows, batchRows] = await Promise.all([
      semiProduct.getCatalog(),
      semiProduct.findAll(),
    ])
    setCatalog(catalogRows)
    setBatches(batchRows)
  }, [])

  const reportError = useCallback((reason: unknown, fallback: string) => {
    const message = reason instanceof Error ? reason.message : fallback
    setError(message)
    showToast(message, 'error')
  }, [showToast])

  const reloadAfterMutation = useCallback(async (operation: string) => {
    try {
      await reload()
    } catch (reason) {
      const detail = reason instanceof Error ? reason.message : 'Lỗi không xác định.'
      const message = `${operation} đã hoàn tất nhưng không tải lại được danh sách: ${detail}`
      setError(message)
      showToast(message, 'error')
    }
  }, [reload, showToast])

  useEffect(() => {
    let active = true
    Promise.all([semiProduct.getCatalog(), semiProduct.findAll()])
      .then(([catalogRows, batchRows]) => {
        if (!active) return
        setCatalog(catalogRows)
        setBatches(batchRows)
        setSelectedProductId(current => current ?? catalogRows[0]?.semiProductId ?? null)
      })
      .catch(reason => {
        if (active) reportError(reason, 'Không tải được dữ liệu mẻ bán thành phẩm.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [reportError])

  const selectedProduct = useMemo(
    () => catalog.find(item => item.semiProductId === selectedProductId) ?? null,
    [catalog, selectedProductId],
  )

  const recipePreview = selectedProduct?.components
    .filter(component => component.recipeDetailId !== null)
    .map(component => ({
      ...component,
      required: Math.ceil(
        Number(component.quantity ?? 0)
        * Number(batchCount || 0)
        * (1 + Number(component.lossPercentage ?? 0) / 100)
        * 100 - 1e-8,
      ) / 100,
    })) ?? []

  const handleCreate = async () => {
    setError('')
    if (!selectedProduct || !selectedProduct.recipeId) {
      setError('Chọn bán thành phẩm có công thức đang hoạt động.')
      return
    }
    const count = Number(batchCount)
    if (!Number.isFinite(count) || count < 0.01 || count > 99.99) {
      setError('Số mẻ phải từ 0,01 đến 99,99.')
      return
    }
    try {
      setSaving(true)
      const created = await semiProduct.create({
        semiProductId: selectedProduct.semiProductId,
        batchCount: count,
        note: note.trim() || undefined,
      })
      showToast(`Đã tạo mẻ ${created.batchCode}; nguyên liệu kho quầy đã được trừ theo FEFO.`)
      setNote('')
      await reloadAfterMutation(`Mẻ ${created.batchCode}`)
    } catch (reason) {
      reportError(reason, 'Không thể tạo mẻ bán thành phẩm.')
    } finally {
      setSaving(false)
    }
  }

  const openDetails = async (batchId: number) => {
    setError('')
    try {
      setSelectedBatch(await semiProduct.findById(batchId))
    } catch (reason) {
      reportError(reason, 'Không tải được chi tiết mẻ.')
    }
  }

  const saveEdit = async () => {
    if (!editingBatch) return
    setError('')
    try {
      setSaving(true)
      await semiProduct.update(editingBatch.batchId, {
        batchCount: editCount ? Number(editCount) : undefined,
        note: editNote,
      })
      setEditingBatch(null)
      showToast('Đã cập nhật mẻ; lô tiêu hao cũ được hoàn nguyên và nguyên liệu mới đã được trừ.')
      await reloadAfterMutation('Cập nhật mẻ')
    } catch (reason) {
      reportError(reason, 'Không thể cập nhật mẻ.')
    } finally {
      setSaving(false)
    }
  }

  const saveRemaining = async () => {
    if (!remainingBatch) return
    setError('')
    try {
      setSaving(true)
      await semiProduct.updateRemaining(remainingBatch.batchId, {
        remainingQuantity: Number(remainingQuantity),
        reason: remainingReason.trim(),
      })
      setRemainingBatch(null)
      showToast('Đã cập nhật số lượng còn lại.')
      await reloadAfterMutation('Cập nhật số lượng tồn')
    } catch (reason) {
      reportError(reason, 'Không thể cập nhật số lượng còn lại.')
    } finally {
      setSaving(false)
    }
  }

  const saveDisposition = async () => {
    if (!batchAction) return
    setError('')
    try {
      setSaving(true)
      await semiProduct.dispose(batchAction.batch.batchId, {
        disposition: batchAction.disposition,
        reason: actionReason.trim(),
      })
      showToast(batchAction.disposition === 'CANCEL'
        ? 'Đã hủy mẻ ghi nhầm và hoàn nguyên nguyên liệu.'
        : 'Đã ghi nhận phần BTP hư hỏng/hao hụt.')
      setBatchAction(null)
      setActionReason('')
      await reloadAfterMutation('Xử lý mẻ')
    } catch (reason) {
      reportError(reason, 'Không thể xử lý mẻ.')
    } finally {
      setSaving(false)
    }
  }

  const closeDetails = () => setSelectedBatch(null)

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--background)' }}>
      <header className="flex shrink-0 items-center gap-4 px-6 py-4"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} className="h-9 w-9 rounded-xl"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>←</button>
        <div>
          <h1 className="font-black text-xl">Nấu bán thành phẩm</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>Trừ kho quầy theo công thức · Theo dõi hạn sử dụng</p>
        </div>
        <div className="flex-1" />
        <button onClick={() => void reload().catch(reason => reportError(reason, 'Không tải lại được dữ liệu.'))}
          className="rounded-xl px-4 py-2 text-sm font-bold"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#CBD5E1' }}>
          Tải lại
        </button>
      </header>

      {error && <p role="alert" className="px-6 pt-3 text-sm font-semibold" style={{ color: '#F87171' }}>{error}</p>}

      <main className="flex-1 overflow-auto p-5">
        <section className="mb-5 grid gap-5 rounded-2xl p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="space-y-4">
            <div>
              <h2 className="font-black">Tạo mẻ mới</h2>
              <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>Chỉ ghi nhận thành công khi đủ nguyên liệu kho quầy.</p>
            </div>
            <label className="block text-xs font-bold" style={{ color: '#94A3B8' }}>
              Bán thành phẩm
              <select value={selectedProductId ?? ''} onChange={event => setSelectedProductId(Number(event.target.value) || null)}
                className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                {catalog.map(item => (
                  <option key={item.semiProductId} value={item.semiProductId}>
                    {item.semiProductName}{item.recipeId ? '' : ' — chưa có công thức'}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-bold" style={{ color: '#94A3B8' }}>
              Số mẻ
              <input type="number" min="0.01" max="99.99" step="0.01" value={batchCount}
                onChange={event => setBatchCount(event.target.value)}
                className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
            </label>
            <label className="block text-xs font-bold" style={{ color: '#94A3B8' }}>
              Ghi chú
              <input value={note} onChange={event => setNote(event.target.value)} maxLength={500}
                className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
            </label>
            <button disabled={saving || !selectedProduct?.recipeId} onClick={() => void handleCreate()}
              className="w-full rounded-xl py-3 text-sm font-black disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14' }}>
              {saving ? 'Đang ghi nhận...' : 'Tạo mẻ và trừ nguyên liệu'}
            </button>
          </div>
          <div className="rounded-xl p-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold">Định lượng công thức</h3>
                <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>
                  {selectedProduct?.recipeNote || selectedProduct?.storageGuide || 'Chọn công thức để xem nguyên liệu.'}
                </p>
              </div>
              {selectedProduct && (
                <span className="text-xs font-bold" style={{ color: '#F59E0B' }}>
                  Dự kiến {amount(Number(selectedProduct.batchStandardOutput) * Number(batchCount || 0))} {selectedProduct.outputUnit}
                </span>
              )}
            </div>
            {recipePreview.length > 0 ? (
              <div className="mt-3 space-y-2">
                {recipePreview.map(component => (
                  <div key={component.recipeDetailId} className="flex justify-between gap-3 text-xs">
                    <span style={{ color: '#CBD5E1' }}>
                      {component.componentName ?? 'Thành phần'}
                      {component.isOptional ? ' (tùy chọn)' : ''}
                    </span>
                    <span className="font-mono-data font-bold">
                      {component.isOptional
                        ? 'Không trừ kho'
                        : `${amount(component.required)} ${component.componentUnit}`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs" style={{ color: '#F87171' }}>Công thức chưa có thành phần để sản xuất.</p>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <div className="flex items-center justify-between gap-3 px-5 py-4"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <div>
              <h2 className="font-black">Mẻ bán thành phẩm tại chi nhánh</h2>
              <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>Danh sách bao gồm mẻ đã dùng, hết hạn và đã hủy.</p>
            </div>
            <span className="rounded-lg px-3 py-1 text-xs font-bold"
              style={{ background: 'var(--muted)', color: '#CBD5E1' }}>{batches.length} mẻ</span>
          </div>
          {loading ? (
            <p className="p-5 text-sm" style={{ color: '#94A3B8' }}>Đang tải mẻ...</p>
          ) : batches.length === 0 ? (
            <p className="p-5 text-sm" style={{ color: '#94A3B8' }}>Chưa có mẻ bán thành phẩm tại chi nhánh này.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Mẻ / BTP', 'Số lượng còn', 'Người nấu', 'Thời gian nấu', 'Hạn dùng', 'Trạng thái', 'Thao tác'].map(label => (
                      <th key={label} className="px-4 py-3 text-xs font-bold uppercase" style={{ color: '#64748B' }}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {batches.map(batch => {
                    const canEdit = isUnexpired(batch)
                      && batch.hasConsumptionLedger
                      && Number(batch.remainingQuantity) === Number(batch.actualProducedQuantity)
                    const canAdjust = isUnexpired(batch)
                    const canDispose = ['ACTIVE', 'EXPIRED'].includes(batch.status)
                      && Number(batch.remainingQuantity) > 0
                    const canCancel = isUnexpired(batch)
                      && batch.hasConsumptionLedger
                      && Number(batch.remainingQuantity) === Number(batch.actualProducedQuantity)
                    return (
                      <tr key={batch.batchId} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td className="px-4 py-3">
                          <p className="font-bold">{batch.semiProductName}</p>
                          <p className="mt-0.5 font-mono-data text-xs" style={{ color: '#64748B' }}>{batch.batchCode}</p>
                        </td>
                        <td className="px-4 py-3 font-mono-data font-bold">
                          {amount(batch.remainingQuantity)} / {amount(batch.actualProducedQuantity)} {batch.outputUnit}
                        </td>
                        <td className="px-4 py-3 text-xs">{batch.cookedByName ?? '—'}</td>
                        <td className="px-4 py-3 text-xs">{dateTime(batch.cookedAt)}</td>
                        <td className="px-4 py-3 text-xs">{dateTime(batch.expiresAt)}</td>
                        <td className="px-4 py-3">
                          <span className="rounded-lg px-2.5 py-1 text-xs font-bold"
                            style={{
                              background: batch.status === 'ACTIVE' ? 'rgba(16,185,129,0.12)' : 'rgba(148,163,184,0.12)',
                              color: batch.status === 'ACTIVE' ? '#10B981' : '#94A3B8',
                            }}>{statusLabels[batch.status]}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button onClick={() => void openDetails(batch.batchId)}
                              className="rounded-lg px-2 py-1.5 text-xs font-bold"
                              style={{ background: 'var(--muted)', color: '#CBD5E1' }}>Chi tiết</button>
                            <button disabled={!canEdit} onClick={() => {
                              setEditingBatch(batch)
                              setEditCount(String(batch.batchCount))
                              setEditNote(batch.note ?? '')
                            }} className="rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-40"
                              style={{ background: 'rgba(245,158,11,0.12)', color: '#F59E0B' }}>Sửa</button>
                            <button disabled={!canAdjust} onClick={() => {
                              setRemainingBatch(batch)
                              setRemainingQuantity(String(batch.remainingQuantity))
                              setRemainingReason('')
                            }} className="rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-40"
                              style={{ background: 'rgba(6,182,212,0.12)', color: '#06B6D4' }}>Còn lại</button>
                            <button disabled={!canCancel} onClick={() => {
                              setBatchAction({ batch, disposition: 'CANCEL' })
                              setActionReason('')
                            }} className="rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-40"
                              style={{ background: 'rgba(148,163,184,0.12)', color: '#CBD5E1' }}>Hủy ghi nhầm</button>
                            <button disabled={!canDispose} onClick={() => {
                              setBatchAction({ batch, disposition: 'WASTE' })
                              setActionReason('')
                            }} className="rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-40"
                              style={{ background: 'rgba(248,113,113,0.12)', color: '#F87171' }}>Hao hụt</button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>

      {(editingBatch || remainingBatch || batchAction || selectedBatch) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto p-4"
          style={{ background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(4px)' }}>
          <div className="my-auto w-full max-w-xl rounded-2xl p-5"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            {editingBatch && (
              <>
                <h2 className="text-lg font-black">Sửa mẻ {editingBatch.batchCode}</h2>
                <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>Chỉ sửa được mẻ chưa sử dụng, chưa hết hạn và do bạn tạo trong ca hiện tại.</p>
                <label className="mt-4 block text-xs font-bold" style={{ color: '#94A3B8' }}>Số mẻ
                  <input type="number" min="0.01" max="99.99" step="0.01" value={editCount}
                    onChange={event => setEditCount(event.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                </label>
                <label className="mt-3 block text-xs font-bold" style={{ color: '#94A3B8' }}>Ghi chú
                  <input value={editNote} onChange={event => setEditNote(event.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                </label>
                <div className="mt-5 flex justify-end gap-2">
                  <button onClick={() => setEditingBatch(null)} className="rounded-xl px-4 py-2 text-sm">Đóng</button>
                  <button disabled={saving} onClick={() => void saveEdit()} className="rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
                    style={{ background: 'var(--primary)', color: '#0B0E14' }}>Lưu</button>
                </div>
              </>
            )}

            {remainingBatch && (
              <>
                <h2 className="text-lg font-black">Cập nhật lượng còn lại</h2>
                <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>{remainingBatch.semiProductName} · tồn hiện tại {amount(remainingBatch.remainingQuantity)} {remainingBatch.outputUnit}. Chỉ được giảm tồn, không tăng tồn thủ công.</p>
                <label className="mt-4 block text-xs font-bold" style={{ color: '#94A3B8' }}>Số lượng đếm được
                  <input type="number" min="0" max={Number(remainingBatch.remainingQuantity)} step="0.01" value={remainingQuantity}
                    onChange={event => setRemainingQuantity(event.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                </label>
                <label className="mt-3 block text-xs font-bold" style={{ color: '#94A3B8' }}>Lý do điều chỉnh
                  <input value={remainingReason} onChange={event => setRemainingReason(event.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                </label>
                <div className="mt-5 flex justify-end gap-2">
                  <button onClick={() => setRemainingBatch(null)} className="rounded-xl px-4 py-2 text-sm">Đóng</button>
                  <button disabled={saving || !remainingReason.trim()} onClick={() => void saveRemaining()} className="rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
                    style={{ background: 'var(--primary)', color: '#0B0E14' }}>Lưu tồn</button>
                </div>
              </>
            )}

            {batchAction && (
              <>
                <h2 className="text-lg font-black">
                  {batchAction.disposition === 'CANCEL' ? 'Hủy mẻ ghi nhầm' : 'Ghi nhận BTP hư hỏng'}
                </h2>
                <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>
                  {batchAction.disposition === 'CANCEL'
                    ? 'Chỉ mẻ chưa dùng mới được hủy; nguyên liệu đã trừ sẽ được hoàn lại.'
                    : `Phần còn lại (${amount(batchAction.batch.remainingQuantity)} ${batchAction.batch.outputUnit}) sẽ được ghi hao hụt, không hoàn nguyên liệu.`}
                </p>
                <label className="mt-4 block text-xs font-bold" style={{ color: '#94A3B8' }}>Lý do
                  <input value={actionReason} onChange={event => setActionReason(event.target.value)}
                    className="mt-1 w-full rounded-xl px-3 py-2.5 text-sm"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                </label>
                <div className="mt-5 flex justify-end gap-2">
                  <button onClick={() => setBatchAction(null)} className="rounded-xl px-4 py-2 text-sm">Đóng</button>
                  <button disabled={saving || !actionReason.trim()} onClick={() => void saveDisposition()} className="rounded-xl px-4 py-2 text-sm font-bold disabled:opacity-50"
                    style={{ background: batchAction.disposition === 'CANCEL' ? 'var(--primary)' : '#EF4444', color: '#fff' }}>
                    Xác nhận
                  </button>
                </div>
              </>
            )}

            {selectedBatch && (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-black">{selectedBatch.semiProductName}</h2>
                    <p className="mt-1 font-mono-data text-xs" style={{ color: '#94A3B8' }}>{selectedBatch.batchCode}</p>
                  </div>
                  <button onClick={closeDetails} className="rounded-lg px-3 py-1.5 text-sm"
                    style={{ background: 'var(--muted)', color: '#CBD5E1' }}>Đóng</button>
                </div>
                <p className="mt-3 text-xs" style={{ color: '#94A3B8' }}>
                  {amount(selectedBatch.remainingQuantity)} / {amount(selectedBatch.actualProducedQuantity)} {selectedBatch.outputUnit}
                  {' · '}Hết hạn {dateTime(selectedBatch.expiresAt)}
                </p>
                <p className="mt-4 whitespace-pre-wrap text-xs" style={{ color: '#94A3B8' }}>
                  {selectedBatch.note || 'Không có ghi chú cho mẻ này.'}
                </p>
                <h3 className="mt-5 text-sm font-bold">Nguyên liệu/lô đã tiêu hao</h3>
                <div className="mt-2 max-h-52 space-y-2 overflow-auto">
                  {selectedBatch.consumptions.map(item => (
                    <div key={item.consumptionId} className="rounded-lg p-2 text-xs"
                      style={{ background: 'var(--muted)', color: item.reversedAt ? '#64748B' : '#CBD5E1' }}>
                      <p className="font-bold">
                        {item.reversedAt ? 'Đã hoàn nguyên · ' : ''}
                        {item.componentName}: {amount(item.quantity)} {item.componentUnit}
                      </p>
                      <p className="mt-1">
                        {item.counterBatchCode ? `Lô quầy ${item.counterBatchCode}` : `Mẻ BTP ${item.sourceBatchCode ?? '—'}`}
                        {' · '}đơn giá {amount(item.unitCost)}
                      </p>
                      {item.reversalReason && <p className="mt-1">Lý do hoàn nguyên: {item.reversalReason}</p>}
                    </div>
                  ))}
                  {selectedBatch.consumptions.length === 0 && (
                    <p className="text-xs" style={{ color: '#64748B' }}>Không có bản ghi tiêu hao. Mẻ có thể được tạo trước khi bật theo dõi lô.</p>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
