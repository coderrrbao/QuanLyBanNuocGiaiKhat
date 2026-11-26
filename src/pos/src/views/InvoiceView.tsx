import { useEffect, useState } from 'react'
import { invoice, type InvoiceRecord } from '../lib/api'

type InvoiceDetails = InvoiceRecord & {
  items: Array<{
    detailId: number
    productName: string
    sizeName: string
    quantity: number
    unitPrice: number | string
    extraPrice: number | string
    subtotal: number | string
    icePercentage: number
    sugarPercentage: number
    toppings: Array<{ toppingName: string; quantity: number; subtotal: number | string }>
  }>
}

interface Props {
  onNavigate: (view: string) => void
  onLock: () => void
  onEndShift?: () => void
}

function money(value: number | string) {
  return `${Number(value).toLocaleString('vi-VN')}đ`
}

function dateTime(value: string) {
  return new Date(value).toLocaleString('vi-VN')
}

export default function InvoiceView({ onNavigate, onLock, onEndShift }: Props) {
  const [records, setRecords] = useState<InvoiceRecord[]>([])
  const [selected, setSelected] = useState<InvoiceDetails | null>(null)
  const [loadingList, setLoadingList] = useState(true)
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [error, setError] = useState('')
  const paidRecords = records.filter(record => record.processingStatus.toLowerCase() === 'paid')

  useEffect(() => {
    let active = true
    invoice.findMyShift()
      .then(result => {
        if (active) setRecords(result)
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được hóa đơn trong ca.')
      })
      .finally(() => {
        if (active) setLoadingList(false)
      })
    return () => { active = false }
  }, [])

  const openInvoice = async (record: InvoiceRecord) => {
    setLoadingDetails(true)
    setError('')
    try {
      const details = await invoice.findByCode(record.invoiceCode) as InvoiceDetails
      setSelected(details)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không tải được chi tiết hóa đơn.')
    } finally {
      setLoadingDetails(false)
    }
  }

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--background)' }}>
      <header className="flex shrink-0 items-center gap-3 px-5 py-4"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={() => onNavigate('pos')}
          className="h-9 rounded-xl px-3 text-sm font-bold"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
          ← POS
        </button>
        <div>
          <h1 className="text-lg font-black">Hóa đơn trong ca</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>Tra cứu và in lại hóa đơn đã thanh toán</p>
        </div>
        <div className="flex-1" />
        {onEndShift && <button onClick={onEndShift} className="rounded-xl px-3 py-2 text-sm font-bold"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>Đóng ca</button>}
        <button onClick={onLock} className="rounded-xl px-3 py-2 text-sm font-bold"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>Khóa POS</button>
      </header>

      {error && <p role="alert" className="px-5 pt-4 text-sm font-semibold" style={{ color: '#F87171' }}>{error}</p>}

      <main className="grid min-h-0 flex-1 grid-cols-2 gap-4 p-5">
        <section className="min-h-0 overflow-auto rounded-2xl"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          {loadingList ? (
            <p className="p-5 text-sm" style={{ color: '#94A3B8' }}>Đang tải hóa đơn...</p>
          ) : paidRecords.length === 0 ? (
            <p className="p-5 text-sm" style={{ color: '#94A3B8' }}>Chưa có hóa đơn đã thanh toán trong ca này.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Mã hóa đơn', 'Thời gian', 'Tổng tiền', 'Trạng thái', ''].map(label => (
                    <th key={label} className="px-4 py-3 text-xs font-bold uppercase" style={{ color: '#64748B' }}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paidRecords.map(record => (
                  <tr key={record.invoiceId} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td className="px-4 py-3 font-semibold">{record.invoiceCode}</td>
                    <td className="px-4 py-3 text-xs" style={{ color: '#94A3B8' }}>{dateTime(record.createdAt)}</td>
                    <td className="px-4 py-3 font-mono-data font-bold">{money(record.finalAmount)}</td>
                    <td className="px-4 py-3 text-xs">{record.processingStatus}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => void openInvoice(record)}
                        className="rounded-lg px-3 py-1.5 text-xs font-bold"
                        style={{ background: 'rgba(245,158,11,0.12)', color: '#F59E0B' }}>
                        Xem
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section className="min-h-0 overflow-auto rounded-2xl p-5"
          style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          {loadingDetails ? (
            <p className="text-sm" style={{ color: '#94A3B8' }}>Đang tải chi tiết...</p>
          ) : !selected ? (
            <p className="text-sm" style={{ color: '#94A3B8' }}>Chọn hóa đơn để xem và in lại.</p>
          ) : (
            <div className="mx-auto max-w-lg">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black">Hóa đơn {selected.invoiceCode}</h2>
                  <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>{dateTime(selected.createdAt)}</p>
                </div>
                <button onClick={() => window.print()}
                  className="rounded-xl px-4 py-2 text-sm font-bold"
                  style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14' }}>
                  In lại
                </button>
              </div>
              <div className="space-y-3">
                {selected.items.map(item => (
                  <div key={item.detailId} className="border-b pb-3" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex justify-between gap-3">
                      <span className="font-semibold">{item.productName} · {item.sizeName} × {item.quantity}</span>
                      <span className="font-mono-data">{money(item.subtotal)}</span>
                    </div>
                    <p className="mt-1 text-xs" style={{ color: '#94A3B8' }}>
                      Đá {item.icePercentage}% · Đường {item.sugarPercentage}%
                    </p>
                    {item.toppings.map((topping, index) => (
                      <p key={`${item.detailId}-${index}`} className="mt-1 text-xs" style={{ color: '#94A3B8' }}>
                        + {topping.toppingName} × {topping.quantity} · {money(topping.subtotal)}
                      </p>
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-5 space-y-2 border-t pt-4 text-sm" style={{ borderColor: 'var(--border)' }}>
                <div className="flex justify-between"><span>Tạm tính</span><span>{money(selected.totalAmount)}</span></div>
                <div className="flex justify-between"><span>Giảm giá</span><span>-{money(selected.discountAmount)}</span></div>
                <div className="flex justify-between text-base font-black">
                  <span>Thành tiền</span><span>{money(selected.finalAmount)}</span>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>
      <style jsx global>{`@media print { body * { visibility: hidden; } section:last-child, section:last-child * { visibility: visible; } section:last-child { position: absolute; inset: 0; width: 100%; overflow: visible; background: white !important; color: black !important; } section:last-child button { display: none; } }`}</style>
    </div>
  )
}
