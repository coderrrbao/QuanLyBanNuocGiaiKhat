import { useState } from 'react';
import NumericInput from '../components/NumericInput'
import { ApiError, employee, shift } from '../lib/api';

interface Props {
  onSuccess: () => void;
}

export default function LoginView({ onSuccess }: Props) {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const [error, setError] = useState('');
  const [loginStep, setLoginStep] = useState<'pin' | 'openShift' | 'success'>('pin');
  const [openingCash, setOpeningCash] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState<number | null>(null);
  const [shiftError, setShiftError] = useState('');
  const [busy, setBusy] = useState(false);
  const verifyPin = async () => {
    try {
      setBusy(true);
      const posEmployee = await employee.posLogin(pin);
      setSelectedScheduleId(posEmployee.schedules[0]?.scheduleId ?? null);
      try {
        const activeShift = await shift.getCurrentSummary();
        shift.setCurrentShift(activeShift);
      } catch (reason) {
        if (!(reason instanceof ApiError && reason.status === 404)) throw reason;
      }
      setError('');
      if (employee.getSession()?.shift) {
        setLoginStep('success');
        setTimeout(onSuccess, 650);
      } else {
        setLoginStep('openShift');
      }
    } catch (reason) {
      employee.logout();
      setShake(true);
      setError(reason instanceof Error ? reason.message : 'Không thể xác thực mã PIN.');
      setTimeout(() => { setPin(''); setShake(false); }, 600);
    } finally {
      setBusy(false);
    }
  };

  const openShift = async () => {
    if (selectedScheduleId === null) {
      setShiftError('Hiện tại bạn không có lịch làm việc hôm nay. Vui lòng liên hệ quản lý.');
      return;
    }
    if (openingCash.trim() === '') {
      setShiftError('Vui lòng nhập tiền đầu ca; nhập 0 nếu không có tiền mặt.');
      return;
    }
    const initialBalance = Number(openingCash);
    if (!Number.isFinite(initialBalance) || initialBalance < 0) {
      setShiftError('Tiền đầu ca phải là số không âm.');
      return;
    }
    try {
      setBusy(true);
      await shift.openCurrentShift({ initialBalance, scheduleId: selectedScheduleId });
      setShiftError('');
      setLoginStep('success');
      setTimeout(onSuccess, 650);
    } catch (reason) {
      setShiftError(reason instanceof Error ? reason.message : 'Không thể mở ca.');
    } finally {
      setBusy(false);
    }
  };

  const append = (digit: string) => {
    if (pin.length >= 8 || busy) return;
    const next = pin + digit;
    setPin(next);
    setError('');
  };

  const backspace = () => {
    setPin(p => p.slice(0, -1));
    setError('');
  };

  const keys = ['1','2','3','4','5','6','7','8','9','','0','⌫'];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center"
      style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 30%, #1a1000 0%, #0B0E14 100%)' }}>

      {loginStep !== 'pin' && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 50,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          background: 'rgba(5,8,13,0.92)',
          backdropFilter: 'blur(10px)',
          padding: 20,
          overflowY: 'auto',
          boxSizing: 'border-box',
        }}>
          <div style={{
            width: 'min(520px, 100%)',
            maxHeight: 'calc(100vh - 40px)',
            overflowY: 'auto',
            margin: 'auto',
            boxSizing: 'border-box',
            border: '1px solid rgba(245,158,11,0.25)',
            borderRadius: 20,
            background: '#141720',
            padding: 28,
            boxShadow: '0 24px 70px rgba(0,0,0,0.55)',
          }}>
            {loginStep === 'openShift' ? (
              <>
                <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, color: '#F1F5F9' }}>Mở ca bán hàng</h2>
                <p style={{ margin: '0 0 18px', color: '#94A3B8', fontSize: 14 }}>
                  Nhập tiền mặt thực tế đầu ca tại {employee.getSession()?.employee.branchName}.
                </p>
                <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, marginBottom: 6 }}>Lịch làm việc</label>
                <select
                  value={selectedScheduleId ?? ''}
                  onChange={event => setSelectedScheduleId(Number(event.target.value) || null)}
                  disabled={(employee.getSession()?.employee.schedules.length ?? 0) < 2}
                  className="w-full px-4 py-3 rounded-xl outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)', marginBottom: 14 }}
                >
                  {(employee.getSession()?.employee.schedules ?? []).map(schedule => (
                    <option key={schedule.scheduleId} value={schedule.scheduleId}>
                      {schedule.shiftName} · {schedule.startTime}–{schedule.endTime}
                    </option>
                  ))}
                </select>
                <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, marginBottom: 6 }}>Tiền đầu ca</label>
                <NumericInput
                  min="0"
                  value={openingCash}
                  onChange={event => setOpeningCash(event.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-lg font-mono-data outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                />
                {shiftError && <p role="alert" style={{ color: '#F87171', fontSize: 13, marginTop: 10 }}>{shiftError}</p>}
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <button
                    onClick={() => { employee.logout(); setLoginStep('pin'); setPin(''); }}
                    style={{ flex: 1, height: 48, borderRadius: 10, border: '1px solid #334155', background: 'transparent', color: '#CBD5E1', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
                  >
                    Hủy
                  </button>
                  <button
                    onClick={openShift}
                    disabled={busy}
                    style={{ flex: 1.4, height: 48, borderRadius: 10, border: 'none', background: '#10B981', color: '#052e20', fontSize: 15, fontWeight: 800, cursor: 'pointer' }}
                  >
                    {busy ? 'Đang mở ca...' : 'Xác nhận mở ca'}
                  </button>
                </div>
              </>
            ) : (
              <div style={{ textAlign: 'center', padding: '22px 10px' }}>
                <div style={{
                  width: 82,
                  height: 82,
                  margin: '0 auto 16px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'rgba(16,185,129,0.15)',
                  border: '2px solid #10B981',
                  color: '#10B981',
                  fontSize: 38,
                  fontWeight: 800,
                }}>✓</div>
                <h2 style={{ margin: '0 0 8px', fontSize: 24, color: '#F1F5F9' }}>Đăng nhập thành công</h2>
                <p style={{ margin: 0, color: '#94A3B8', fontSize: 15 }}>Phiên POS và ca làm việc đã sẵn sàng.</p>
              </div>
            )}
          </div>
        </div>
      )}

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
        <p className="text-xs text-center" style={{ color: '#64748B' }}>Mỗi nhân viên đăng nhập bằng PIN riêng đã được cấp</p>

        {/* Dots */}
        <div className={`flex gap-3 ${shake ? 'animate-[wiggle0.5s_ease]' : ''}`}
          style={{ animation: shake ? 'shake 0.5s ease' : 'none' }}>
          {Array.from({ length: 8 }).map((_, i) => (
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
                disabled={busy}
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

        <button
          onClick={verifyPin}
          disabled={busy || pin.length < 4}
          className="w-full h-12 rounded-xl text-sm font-black"
          style={{
            background: 'linear-gradient(135deg,#F59E0B,#D97706)',
            color: '#0B0E14',
            border: 'none',
            opacity: busy || pin.length < 4 ? 0.55 : 1,
          }}
        >
          {busy ? 'Đang xác thực...' : 'Đăng nhập'}
        </button>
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
