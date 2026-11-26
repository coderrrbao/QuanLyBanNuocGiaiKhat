import { useEffect, useState } from 'react'
import { shift, type ShiftSummary } from '../lib/api/shift'

interface Props { onBack: () => void }

function money(value: number | string) {
  return `${Number(value).toLocaleString('vi-VN')}đ`
}

export default function RevenueView({ onBack }: Props) {
  const [summary, setSummary] = useState<ShiftSummary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    shift.getCurrentSummary()
      .then(result => { if (active) setSummary(result) })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được tổng kết ca.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--background)' }}>
      <header className="flex shrink-0 items-center gap-4 px-6 py-4"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} className="h-9 w-9 rounded-xl"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>←</button>
        <div>
          <h1 className="font-black text-xl">Tổng kết ca hiện tại</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>Báo cáo ngày/tháng chưa có API.</p>
        </div>
      </header>
      <main className="flex-1 overflow-auto p-6">
        {loading && <p className="text-sm" style={{ color: '#94A3B8' }}>Đang tải dữ liệu ca...</p>}
        {error && <p role="alert" className="text-sm font-semibold" style={{ color: '#F87171' }}>{error}</p>}
        {summary && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['Doanh thu', money(summary.revenue)],
              ['Số hóa đơn', String(summary.orderCount)],
              ['Tiền mặt', money(summary.cash)],
              ['Chuyển khoản', money(summary.bankTurnover)],
              ['Tiền mặt dự kiến trong két', money(summary.expectedCash)],
              ['Tiền đầu ca', money(summary.initialBalance)],
            ].map(([label, value]) => (
              <article key={label} className="rounded-2xl p-5"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: '#64748B' }}>{label}</p>
                <p className="mt-2 text-2xl font-black font-mono-data" style={{ color: 'var(--primary)' }}>{value}</p>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
