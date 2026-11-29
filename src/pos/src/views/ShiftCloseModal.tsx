import { useEffect, useState } from 'react';
import NumericInput from '../components/NumericInput'
import { shift } from '../lib/api';

interface Props {
  onClose: () => void;
  onConfirm: () => void;
}

export default function ShiftCloseModal({ onClose, onConfirm }: Props) {
  const [cashAmount, setCashAmount] = useState('');
  const [note, setNote] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [apiError, setApiError] = useState('');
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [summary, setSummary] = useState<{
    shiftCode: string
    openTime: string
    revenue: number
    cash: number
    transfer: number
    orders: number
    expectedCash: number
  } | null>(null);

  useEffect(() => {
    let active = true;
    shift.getCurrentSummary()
      .then(result => {
        if (!active) return;
        setSummary({
          shiftCode: result.shiftCode,
          openTime: result.openTime,
          revenue: Number(result.revenue),
          cash: Number(result.cash),
          transfer: Number(result.bankTurnover),
          orders: Number(result.orderCount),
          expectedCash: Number(result.expectedCash),
        });
      })
      .catch(error => { if (active) setApiError(error instanceof Error ? error.message : 'Không tải được tổng kết ca.'); })
      .finally(() => { if (active) setSummaryLoading(false); });
    return () => { active = false; };
  }, []);

  const systemRevenue = summary?.revenue ?? 0;
  const systemCash = summary?.cash ?? 0;
  const systemTransfer = summary?.transfer ?? 0;
  const systemOrders = summary?.orders ?? 0;

  const actualCash = Number(cashAmount);
  const diff = actualCash - (summary?.expectedCash ?? 0);

  const handleConfirm = async () => {
    if (!cashAmount.trim()) {
      setApiError('Vui lòng nhập số tiền mặt thực tế trong két cuối ca.');
      return;
    }
    if (!Number.isFinite(actualCash) || actualCash < 0) {
      setApiError('Số tiền cuối ca phải là số không âm.');
      return;
    }
    setSaving(true);
    setApiError('');
    try {
      await shift.closeCurrentShift({
        actualCash,
        explanation: note,
      });
      setApiError('');
      setConfirmed(true);
      setTimeout(() => { onConfirm(); }, 1200);
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Không thể kết ca.')
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}>
      <div className="w-[520px] rounded-2xl overflow-hidden"
        style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 80px rgba(0,0,0,0.6)' }}>

        {confirmed ? (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
              style={{ background: 'rgba(16,185,129,0.15)', border: '2px solid rgba(16,185,129,0.4)' }}>
              ✓
            </div>
            <h3 className="font-black text-xl" style={{ color: '#10B981' }}>Kết ca thành công!</h3>
            <p className="text-sm" style={{ color: '#94A3B8' }}>Dữ liệu đã được lưu. Đang đăng xuất...</p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="px-6 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--border)', background: 'var(--muted)' }}>
              <div>
                <h2 className="font-black text-lg">📋 Kết ca làm việc</h2>
                <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>
                  {summaryLoading
                    ? 'Đang tải thông tin ca...'
                    : summary
                      ? `${summary.shiftCode} · Mở lúc ${new Date(summary.openTime).toLocaleString('vi-VN')}`
                      : 'Không tải được thông tin ca'}
                </p>
              </div>
              <button onClick={onClose} disabled={saving} style={{ color: '#94A3B8', fontSize: '20px' }}>✕</button>
            </div>

            <div className="px-6 py-4 flex flex-col gap-5">
              {apiError && <p role="alert" className="text-sm font-semibold" style={{ color: '#F87171' }}>{apiError}</p>}
              {/* System Summary */}
              <div className="rounded-xl p-4" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                <p className="text-xs font-bold uppercase tracking-widest mb-3" style={{ color: '#64748B' }}>
                  Tổng kết hệ thống
                </p>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Tổng doanh thu', value: summaryLoading ? 'Đang tải...' : systemRevenue.toLocaleString('vi-VN') + 'đ', color: 'var(--primary)' },
                    { label: 'Tiền mặt (HT)', value: summaryLoading ? 'Đang tải...' : systemCash.toLocaleString('vi-VN') + 'đ', color: '#06B6D4' },
                    { label: 'Chuyển khoản (HT)', value: summaryLoading ? 'Đang tải...' : systemTransfer.toLocaleString('vi-VN') + 'đ', color: '#10B981' },
                  ].map(s => (
                    <div key={s.label} className="text-center">
                      <p className="text-xs" style={{ color: '#64748B' }}>{s.label}</p>
                      <p className="font-mono-data font-black text-sm mt-1" style={{ color: s.color }}>{s.value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 flex justify-center" style={{ borderTop: '1px solid var(--border)' }}>
                  <p className="text-xs" style={{ color: '#64748B' }}>
                    Số đơn: <span className="font-mono-data font-bold" style={{ color: '#94A3B8' }}>{systemOrders}</span>
                  </p>
                </div>
              </div>

              {/* Actual Input */}
              <div className="flex flex-col gap-3">
                <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>
                  Kiểm đếm thực tế
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold" style={{ color: '#94A3B8' }}>💵 Tiền mặt thực tế cuối ca (bắt buộc)</label>
                    <NumericInput min="0" required value={cashAmount}
                      disabled={saving}
                      onChange={e => { setCashAmount(e.target.value); setApiError(''); }}
                      placeholder={String(summary?.expectedCash ?? '')}
                      className="w-full mt-1 px-4 py-3 rounded-xl text-sm font-mono-data outline-none"
                      style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                    <p className="mt-1 text-[11px]" style={{ color: '#64748B' }}>
                      Nhập tiền thực đếm trong két cuối ca, gồm tiền đầu ca; không gồm chuyển khoản.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold" style={{ color: '#94A3B8' }}>Tiền mặt hệ thống cần đối soát</p>
                    <p className="mt-1 px-4 py-3 rounded-xl text-sm font-mono-data font-bold"
                      style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                      {summaryLoading ? 'Đang tải...' : summary
                        ? `${Number(summary.expectedCash).toLocaleString('vi-VN')}đ`
                        : 'Không tải được'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Difference */}
              {cashAmount && summary && Number.isFinite(actualCash) && actualCash >= 0 && (
                <div className="rounded-xl p-4 flex items-center justify-between"
                  style={{
                    background: diff === 0 ? 'rgba(16,185,129,0.08)' : diff > 0 ? 'rgba(6,182,212,0.08)' : 'rgba(248,113,113,0.08)',
                    border: `1px solid ${diff === 0 ? 'rgba(16,185,129,0.25)' : diff > 0 ? 'rgba(6,182,212,0.25)' : 'rgba(248,113,113,0.25)'}`
                  }}>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>Chênh lệch</p>
                    <p className="font-mono-data font-black text-lg mt-0.5"
                      style={{ color: diff === 0 ? '#10B981' : diff > 0 ? '#06B6D4' : '#F87171' }}>
                      {diff > 0 ? '+' : ''}{diff.toLocaleString('vi-VN')}đ
                    </p>
                  </div>
                  <p className="text-sm" style={{ color: '#64748B' }}>
                    {diff === 0 ? '✓ Khớp chính xác' : diff > 0 ? '↑ Thừa tiền' : '↓ Thiếu tiền'}
                  </p>
                </div>
              )}

              {/* Note */}
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#64748B' }}>
                  Ghi chú bàn giao
                </label>
                <textarea value={note} onChange={e => setNote(e.target.value)}
                  rows={2}
                  placeholder="Tình trạng ca, sự cố, ghi chú..."
                  className="w-full mt-1 px-4 py-3 rounded-xl text-sm outline-none resize-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>

              {/* Actions */}
              <div className="flex gap-3">
                <button onClick={onClose} disabled={saving}
                  className="flex-1 py-3 rounded-xl text-sm font-bold"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
                  Hủy
                </button>
                <button onClick={handleConfirm} disabled={saving || summaryLoading}
                  className="flex-1 py-3 rounded-xl text-sm font-black"
                  style={{ background: 'linear-gradient(135deg,#10B981,#059669)', color: '#fff', border: 'none', boxShadow: '0 4px 16px rgba(16,185,129,0.3)' }}>
                  {saving ? 'Đang kết ca...' : '✓ Xác nhận kết ca'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
