import { useEffect, useRef, useState } from 'react';
import { ApiError, employee, shift } from '../lib/api';

interface Props {
  onSuccess: () => void;
}

export default function LoginView({ onSuccess }: Props) {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const [error, setError] = useState('');
  const [faceStep, setFaceStep] = useState<'pin' | 'camera' | 'openShift' | 'success'>('pin');
  const [cameraError, setCameraError] = useState('');
  const [openingCash, setOpeningCash] = useState('');
  const [shiftError, setShiftError] = useState('');
  const [busy, setBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (faceStep !== 'camera') return;

    let cancelled = false;
    setCameraError('');

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Trình duyệt không hỗ trợ truy cập camera.');
      return;
    }

    navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    }).then(stream => {
      if (cancelled) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    }).catch(() => {
      if (!cancelled) setCameraError('Không thể bật camera. Hãy cho phép truy cập camera rồi thử lại.');
    });

    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    };
  }, [faceStep]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;
  };

  const continueWithPinOnly = () => {
    stopCamera();
    if (employee.getSession()?.shift) {
      setFaceStep('success');
      setTimeout(onSuccess, 650);
    } else {
      setFaceStep('openShift');
    }
  };

  const verifyPin = async () => {
    try {
      setBusy(true);
      await employee.posLogin(pin);
      try {
        const activeShift = await shift.getCurrentSummary();
        shift.setCurrentShift(activeShift);
      } catch (reason) {
        if (!(reason instanceof ApiError && reason.status === 404)) throw reason;
      }
      setError('');
      setFaceStep('camera');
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
      await shift.openCurrentShift({ initialBalance });
      setShiftError('');
      setFaceStep('success');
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

      {faceStep !== 'pin' && (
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
            {faceStep === 'camera' ? (
              <>
                <div style={{ textAlign: 'center', marginBottom: 18 }}>
                  <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, color: '#F1F5F9' }}>Xác thực khuôn mặt</h2>
                  <p style={{ margin: 0, color: '#94A3B8', fontSize: 15 }}>Nhìn thẳng vào camera để bắt đầu ca làm</p>
                </div>

                <div style={{
                  position: 'relative',
                  width: 'min(360px, 100%)',
                  aspectRatio: '4 / 3',
                  margin: '0 auto 18px',
                  overflow: 'hidden',
                  borderRadius: 18,
                  background: '#080A0F',
                  border: '2px solid #F59E0B',
                  boxShadow: '0 0 32px rgba(245,158,11,0.18)',
                }}>
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }}
                  />
                  <div style={{
                    position: 'absolute',
                    inset: '12%',
                    border: '2px solid rgba(16,185,129,0.95)',
                    borderRadius: '48%',
                    boxShadow: '0 0 0 9999px rgba(0,0,0,0.12)',
                  }} />
                  <div style={{
                    position: 'absolute',
                    left: '12%',
                    right: '12%',
                    height: 2,
                    background: '#10B981',
                    boxShadow: '0 0 12px #10B981',
                    animation: 'faceScan 2s ease-in-out infinite',
                  }} />
                </div>

                {cameraError ? (
                  <p style={{ color: '#F87171', textAlign: 'center', fontSize: 13, margin: '0 0 14px' }}>{cameraError}</p>
                ) : (
                  <p style={{ color: '#CBD5E1', textAlign: 'center', fontSize: 13, margin: '0 0 14px' }}>Camera đang hoạt động · Đang quét khuôn mặt...</p>
                )}
                <p style={{ color: '#94A3B8', textAlign: 'center', fontSize: 12, margin: '0 0 14px' }}>
                  Backend hiện chưa xác minh liveness; bước này chỉ hiển thị camera.
                </p>

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={() => { stopCamera(); employee.logout(); setFaceStep('pin'); setPin(''); setError(''); }}
                    style={{ flex: 1, height: 48, borderRadius: 10, border: '1px solid #334155', background: 'transparent', color: '#CBD5E1', fontSize: 15, fontWeight: 700, cursor: 'pointer' }}
                  >
                    Quay lại
                  </button>
                  <button
                    onClick={continueWithPinOnly}
                    style={{ flex: 1.4, height: 48, borderRadius: 10, border: 'none', background: '#10B981', color: '#052e20', fontSize: 15, fontWeight: 800, cursor: 'pointer' }}
                  >
                    Tiếp tục chỉ với PIN
                  </button>
                </div>
              </>
            ) : faceStep === 'openShift' ? (
              <>
                <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 800, color: '#F1F5F9' }}>Mở ca bán hàng</h2>
                <p style={{ margin: '0 0 18px', color: '#94A3B8', fontSize: 14 }}>
                  Nhập tiền mặt thực tế đầu ca tại {employee.getSession()?.employee.branchName}.
                </p>
                <label style={{ display: 'block', color: '#CBD5E1', fontSize: 13, marginBottom: 6 }}>Tiền đầu ca</label>
                <input
                  type="number"
                  min="0"
                  value={openingCash}
                  onChange={event => setOpeningCash(event.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-lg font-mono-data outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                />
                {shiftError && <p role="alert" style={{ color: '#F87171', fontSize: 13, marginTop: 10 }}>{shiftError}</p>}
                <div style={{ display: 'flex', gap: 10, marginTop: 18 }}>
                  <button
                    onClick={() => { employee.logout(); setFaceStep('pin'); setPin(''); }}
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
                <h2 style={{ margin: '0 0 8px', fontSize: 24, color: '#F1F5F9' }}>Xác thực thành công</h2>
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
        @keyframes faceScan {
          0%, 100% { top: 12%; }
          50% { top: 86%; }
        }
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
