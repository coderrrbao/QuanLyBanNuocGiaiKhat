import { useState } from 'react';

const correctPin = '1234';

interface Props {
  onSuccess: () => void;
}

export default function LoginView({ onSuccess }: Props) {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const [error, setError] = useState('');

  const append = (digit: string) => {
    if (pin.length >= 6) return;
    const next = pin + digit;
    setPin(next);
    setError('');
    if (next.length === correctPin.length) {
      setTimeout(() => {
        if (next === correctPin) {
          onSuccess();
        } else {
          setShake(true);
          setError('Mã PIN không đúng');
          setTimeout(() => { setPin(''); setShake(false); }, 600);
        }
      }, 200);
    }
  };

  const backspace = () => {
    setPin(p => p.slice(0, -1));
    setError('');
  };

  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center"
      style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 30%, #1a1000 0%, #0B0E14 100%)' }}>

      {/* Brand */}
      <div className="mb-10 flex flex-col items-center gap-3">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl"
          style={{ background: 'linear-gradient(135deg, #F59E0B, #D97706)', boxShadow: '0 8px 32px rgba(245,158,11,0.35)' }}>
          🧋
        </div>
        <h1 className="text-2xl font-black tracking-tight" style={{ color: '#F1F5F9' }}>Trà Sữa Đài Loan</h1>
        <p className="text-sm font-medium" style={{ color: '#94A3B8' }}>Hệ thống POS quản lý cửa hàng</p>
      </div>

      {/* PIN Card */}
      <div className="w-80 rounded-2xl p-8 flex flex-col items-center gap-6"
        style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 24px 64px rgba(0,0,0,0.5)' }}>

        <p className="text-sm font-semibold tracking-widest uppercase" style={{ color: '#94A3B8' }}>Nhập mã PIN</p>

        {/* Dots */}
        <div className={`flex gap-3 ${shake ? 'animate-[wiggle0.5s_ease]' : ''}`}
          style={{ animation: shake ? 'shake 0.5s ease' : 'none' }}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="w-4 h-4 rounded-full transition-all duration-200"
              style={{
                background: i < pin.length ? 'var(--primary)' : 'transparent',
                border: `2px solid ${i < pin.length ? 'var(--primary)' : 'rgba(255,255,255,0.2)'}`,
                transform: i < pin.length ? 'scale(1.15)' : 'scale(1)',
                boxShadow: i < pin.length ? '0 0 10px rgba(245,158,11,0.5)' : 'none'
              }} />
          ))}
        </div>

        {error && (
          <p className="text-xs font-semibold" style={{ color: '#F87171' }}>{error}</p>
        )}

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3 w-full">
          {keys.map((k, i) => {
            if (k === '') return <div key={i} />;
            const isBack = k === '⌫';
            return (
              <button
                key={i}
                onClick={() => isBack ? backspace() : append(k)}
                className="h-14 rounded-xl text-lg font-bold flex items-center justify-center select-none active:scale-95"
                style={{
                  background: isBack ? 'rgba(248,113,113,0.12)' : 'var(--muted)',
                  color: isBack ? '#F87171' : 'var(--foreground)',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.05)'
                }}
                onMouseEnter={e => (e.currentTarget.style.background = isBack ? 'rgba(248,113,113,0.2)' : '#2a2f3e')}
                onMouseLeave={e => (e.currentTarget.style.background = isBack ? 'rgba(248,113,113,0.12)' : 'var(--muted)')}
              >
                {k}
              </button>
            );
          })}
        </div>

        <p className="text-xs" style={{ color: '#475569' }}>Mã PIN mặc định: <span className="font-mono-data font-semibold" style={{ color: '#64748B' }}>1234</span></p>
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-6px); }
          80% { transform: translateX(6px); }
        }
      `}</style>
    </div>
  );
}
