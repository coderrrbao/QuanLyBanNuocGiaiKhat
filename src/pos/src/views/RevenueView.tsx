import { useState } from 'react';

const managerPin = '9999';

type Tab = 'day' | 'month' | 'year';

const HOURLY = [
  { hour: '07:00', revenue: 285000, orders: 9 },
  { hour: '08:00', revenue: 520000, orders: 17 },
  { hour: '09:00', revenue: 410000, orders: 13 },
  { hour: '10:00', revenue: 680000, orders: 22 },
  { hour: '11:00', revenue: 840000, orders: 28 },
  { hour: '12:00', revenue: 1250000, orders: 41 },
  { hour: '13:00', revenue: 960000, orders: 32 },
  { hour: '14:00', revenue: 720000, orders: 24 },
  { hour: '15:00', revenue: 580000, orders: 19 },
  { hour: '16:00', revenue: 890000, orders: 29 },
  { hour: '17:00', revenue: 1100000, orders: 36 },
  { hour: '18:00', revenue: 1380000, orders: 45 },
  { hour: '19:00', revenue: 1050000, orders: 34 },
  { hour: '20:00', revenue: 620000, orders: 20 },
];

const DAILY = Array.from({ length: 15 }, (_, i) => ({
  day: i + 1,
  revenue: Math.floor(Math.random() * 5000000 + 3000000),
  orders: Math.floor(Math.random() * 150 + 80),
}));

const MONTHLY = [
  { month: 'T1', revenue: 82500000, orders: 2650 },
  { month: 'T2', revenue: 74200000, orders: 2380 },
  { month: 'T3', revenue: 91000000, orders: 2920 },
  { month: 'T4', revenue: 88500000, orders: 2840 },
  { month: 'T5', revenue: 96200000, orders: 3090 },
  { month: 'T6', revenue: 103000000, orders: 3310 },
  { month: 'T7', revenue: 112000000, orders: 3600 },
  { month: 'T8', revenue: 108000000, orders: 3470 },
  { month: 'T9', revenue: 95500000, orders: 3070 },
  { month: 'T10', revenue: 87000000, orders: 2800 },
  { month: 'T11', revenue: 79500000, orders: 2560 },
  { month: 'T12', revenue: 118000000, orders: 3800 },
];

function fmt(n: number) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'tr';
  if (n >= 1000) return (n / 1000).toFixed(0) + 'k';
  return n.toLocaleString('vi-VN');
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div className="w-full h-1.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }}>
      <div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: color }} />
    </div>
  );
}

interface Props { onBack: () => void }

export default function RevenueView({ onBack }: Props) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [shake, setShake] = useState(false);
  const [tab, setTab] = useState<Tab>('day');

  const appendPin = (d: string) => {
    const next = pin + d;
    setPin(next);
    setPinError('');
    if (next.length === 4) {
      if (next === managerPin) {
        setUnlocked(true);
      } else {
        setShake(true);
        setPinError('PIN quản lý không đúng');
        setTimeout(() => { setPin(''); setShake(false); }, 600);
      }
    }
  };

  const dayTotal = HOURLY.reduce((s, h) => s + h.revenue, 0);
  const dayOrders = HOURLY.reduce((s, h) => s + h.orders, 0);
  const maxHourly = Math.max(...HOURLY.map(h => h.revenue));
  const maxDaily = Math.max(...DAILY.map(d => d.revenue));
  const maxMonthly = Math.max(...MONTHLY.map(m => m.revenue));
  const yearTotal = MONTHLY.reduce((s, m) => s + m.revenue, 0);
  const monthTotal = DAILY.reduce((s, d) => s + d.revenue, 0);

  if (!unlocked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center"
        style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 30%, #0d1a0d 0%, #0B0E14 100%)' }}>
        <button onClick={onBack}
          className="absolute top-6 left-6 px-4 py-2 rounded-xl text-sm font-bold"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
          ← Quay lại
        </button>
        <div className="mb-10 flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
            style={{ background: 'linear-gradient(135deg,#10B981,#059669)', boxShadow: '0 8px 32px rgba(16,185,129,0.35)' }}>
            📊
          </div>
          <h1 className="text-xl font-black">Xem Doanh Thu</h1>
          <p className="text-sm" style={{ color: '#94A3B8' }}>Yêu cầu mã PIN quản lý</p>
        </div>
        <div className="w-80 rounded-2xl p-8 flex flex-col items-center gap-6"
          style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 24px 64px rgba(0,0,0,0.5)' }}>
          <div className={`flex gap-3 ${shake ? 'animate-[shake0.5s_ease]' : ''}`}
            style={{ animation: shake ? 'shake 0.5s ease' : 'none' }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-4 h-4 rounded-full"
                style={{
                  background: i < pin.length ? '#10B981' : 'transparent',
                  border: `2px solid ${i < pin.length ? '#10B981' : 'rgba(255,255,255,0.2)'}`,
                  boxShadow: i < pin.length ? '0 0 10px rgba(16,185,129,0.5)' : 'none'
                }} />
            ))}
          </div>
          {pinError && <p className="text-xs font-semibold" style={{ color: '#F87171' }}>{pinError}</p>}
          <div className="grid grid-cols-3 gap-3 w-full">
            {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k, i) => {
              if (k === '') return <div key={i} />;
              const isBack = k === '⌫';
              return (
                <button key={i}
                  onClick={() => isBack ? setPin(p => p.slice(0, -1)) : appendPin(k)}
                  className="h-14 rounded-xl text-lg font-bold flex items-center justify-center"
                  style={{
                    background: isBack ? 'rgba(248,113,113,0.12)' : 'var(--muted)',
                    color: isBack ? '#F87171' : 'var(--foreground)',
                    border: '1px solid var(--border)'
                  }}>
                  {k}
                </button>
              );
            })}
          </div>
          <p className="text-xs" style={{ color: '#475569' }}>PIN quản lý: <span className="font-mono-data" style={{ color: '#64748B' }}>9999</span></p>
        </div>
        <style>{`@keyframes shake{0%,100%{transform:translateX(0)}20%{transform:translateX(-8px)}40%{transform:translateX(8px)}60%{transform:translateX(-6px)}80%{transform:translateX(6px)}}`}</style>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      <header className="px-6 py-4 flex items-center gap-4 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>←</button>
        <h1 className="font-black text-xl">📊 Kiểm kê Doanh thu</h1>
        <div className="flex-1" />
        <div className="flex rounded-xl overflow-hidden" style={{ border: '1px solid var(--border)' }}>
          {[{ k: 'day', l: 'Ngày' }, { k: 'month', l: 'Tháng' }, { k: 'year', l: 'Năm' }].map(t => (
            <button key={t.k} onClick={() => setTab(t.k as Tab)}
              className="px-5 py-2 text-sm font-bold"
              style={{
                background: tab === t.k ? 'linear-gradient(135deg,#10B981,#059669)' : 'var(--muted)',
                color: tab === t.k ? '#fff' : '#94A3B8',
                border: 'none'
              }}>
              {t.l}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        {/* Day Tab */}
        {tab === 'day' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Doanh thu hôm nay', value: dayTotal.toLocaleString('vi-VN') + 'đ', color: '#10B981', icon: '💰' },
                { label: 'Số đơn hàng', value: dayOrders, color: '#06B6D4', icon: '🧋' },
                { label: 'TB / đơn', value: Math.round(dayTotal / dayOrders).toLocaleString('vi-VN') + 'đ', color: '#F59E0B', icon: '📈' },
              ].map(s => (
                <div key={s.label} className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">{s.icon}</span>
                    <p className="text-xs font-semibold uppercase tracking-widest" style={{ color: '#64748B' }}>{s.label}</p>
                  </div>
                  <p className="text-2xl font-black font-mono-data" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
                <h3 className="font-bold text-sm">Doanh thu theo giờ — {new Date().toLocaleDateString('vi-VN')}</h3>
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Khung giờ', 'Doanh thu', 'Đơn hàng', 'Tỉ lệ'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {HOURLY.map(row => (
                    <tr key={row.hour} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                      <td className="px-5 py-3 font-mono-data text-sm font-semibold">{row.hour}</td>
                      <td className="px-5 py-3 font-mono-data font-bold" style={{ color: '#10B981' }}>{row.revenue.toLocaleString('vi-VN')}đ</td>
                      <td className="px-5 py-3 font-mono-data">{row.orders}</td>
                      <td className="px-5 py-3 w-32"><MiniBar value={row.revenue} max={maxHourly} color="#10B981" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Month Tab */}
        {tab === 'month' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Tổng tháng 1/2024', value: monthTotal.toLocaleString('vi-VN') + 'đ', color: '#10B981' },
                { label: 'Tổng đơn hàng', value: DAILY.reduce((s, d) => s + d.orders, 0), color: '#06B6D4' },
                { label: 'TB / ngày', value: Math.round(monthTotal / DAILY.length).toLocaleString('vi-VN') + 'đ', color: '#F59E0B' },
              ].map(s => (
                <div key={s.label} className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#64748B' }}>{s.label}</p>
                  <p className="text-2xl font-black font-mono-data" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Ngày', 'Doanh thu', 'Đơn hàng', 'Biểu đồ'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAILY.map(row => (
                    <tr key={row.day} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                      <td className="px-5 py-3 font-mono-data font-semibold">{String(row.day).padStart(2, '0')}/01/2024</td>
                      <td className="px-5 py-3 font-mono-data font-bold" style={{ color: '#10B981' }}>{row.revenue.toLocaleString('vi-VN')}đ</td>
                      <td className="px-5 py-3 font-mono-data">{row.orders}</td>
                      <td className="px-5 py-3 w-40"><MiniBar value={row.revenue} max={maxDaily} color="#10B981" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Year Tab */}
        {tab === 'year' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Tổng năm 2024', value: yearTotal.toLocaleString('vi-VN') + 'đ', color: '#10B981' },
                { label: 'Tổng đơn hàng', value: MONTHLY.reduce((s, m) => s + m.orders, 0).toLocaleString(), color: '#06B6D4' },
                { label: 'Tháng cao nhất', value: MONTHLY.reduce((a, b) => a.revenue > b.revenue ? a : b).month, color: '#F59E0B' },
              ].map(s => (
                <div key={s.label} className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                  <p className="text-xs font-semibold uppercase tracking-widest mb-2" style={{ color: '#64748B' }}>{s.label}</p>
                  <p className="text-2xl font-black font-mono-data" style={{ color: s.color }}>{s.value}</p>
                </div>
              ))}
            </div>
            {/* Bar Chart Visual */}
            <div className="rounded-2xl p-5" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <h3 className="font-bold text-sm mb-4">Doanh thu 12 tháng — 2024</h3>
              <div className="flex items-end gap-2 h-32">
                {MONTHLY.map(m => (
                  <div key={m.month} className="flex-1 flex flex-col items-center gap-1">
                    <div className="w-full rounded-t-lg"
                      style={{
                        height: `${(m.revenue / maxMonthly) * 100}%`,
                        background: m.revenue === maxMonthly ? 'linear-gradient(135deg,#F59E0B,#D97706)' : 'linear-gradient(135deg,#10B981,#059669)',
                        minHeight: '4px'
                      }} />
                    <span className="text-xs font-mono-data" style={{ color: '#64748B' }}>{m.month}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Tháng', 'Doanh thu', 'Đơn hàng', 'Biểu đồ'].map(h => (
                      <th key={h} className="px-5 py-3 text-left text-xs font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MONTHLY.map(row => (
                    <tr key={row.month} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                      <td className="px-5 py-3 font-semibold">{row.month}/2024</td>
                      <td className="px-5 py-3 font-mono-data font-bold" style={{ color: '#10B981' }}>{(row.revenue / 1000000).toFixed(1)}tr đ</td>
                      <td className="px-5 py-3 font-mono-data">{row.orders.toLocaleString()}</td>
                      <td className="px-5 py-3 w-40"><MiniBar value={row.revenue} max={maxMonthly} color="#10B981" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
