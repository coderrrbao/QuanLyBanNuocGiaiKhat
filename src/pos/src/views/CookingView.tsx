import { useState, useEffect } from 'react';

type Status = 'pending' | 'cooking' | 'done' | 'expired';

interface Batch {
  id: number;
  name: string;
  qty: number;
  unit: string;
  startTime: string;
  duration: number; // Thời gian nấu (phút)
  shelfLife?: number; // Thời gian sử dụng tối đa sau khi nấu xong (phút, mặc định 240 phút = 4 tiếng)
  status: Status;
  note: string;
}

const statusLabel: Record<Status, string> = {
  pending: 'Chờ nấu',
  cooking: 'Đang nấu',
  done: 'Còn hạn dùng',
  expired: 'Đã hết hạn',
};

const statusColor: Record<Status, { bg: string; text: string }> = {
  pending: { bg: 'rgba(245,158,11,0.12)', text: '#F59E0B' },
  cooking: { bg: 'rgba(6,182,212,0.12)', text: '#06B6D4' },
  done: { bg: 'rgba(16,185,129,0.12)', text: '#10B981' },
  expired: { bg: 'rgba(248,113,113,0.12)', text: '#F87171' },
};

const btpOptions = ['Trân châu đen', 'Trân châu trắng', 'Thạch dừa', 'Kem phô mai', 'Pudding trứng', 'Sốt caramel', 'Xi rô đào', 'Nước cốt dừa'];

function timeAgo(iso: string) {
  const diff = (Date.now() - new Date(iso).getTime()) / 60000;
  if (diff < 1) return 'vừa xong';
  if (diff < 60) return `${Math.floor(diff)} phút trước`;
  return `${Math.floor(diff / 60)} giờ trước`;
}

function Progress({ startTime, duration, status, shelfLife = 240 }: { startTime: string; duration: number; status: Status; shelfLife?: number }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const update = () => {
      const elapsed = (Date.now() - new Date(startTime).getTime()) / 60000;
      if (status === 'cooking') {
        setPct(Math.min(100, (elapsed / duration) * 100));
      } else if (status === 'done') {
        // Đếm ngược phần trăm thời gian sử dụng còn lại
        const timeSinceDone = elapsed - duration;
        const remainingPct = Math.max(0, 100 - (timeSinceDone / shelfLife) * 100);
        setPct(remainingPct);
      } else if (status === 'expired') {
        setPct(100);
      } else {
        setPct(0);
      }
    };

    update();
    const t = setInterval(update, 5000);
    return () => clearInterval(t);
  }, [startTime, duration, status, shelfLife]);

  return (
    <div className="w-full h-1.5 rounded-full mt-2" style={{ background: 'rgba(255,255,255,0.06)' }}>
      <div className="h-full rounded-full transition-all duration-1000"
        style={{
          width: `${pct}%`,
          background: status === 'done' ? '#10B981' : status === 'expired' ? '#F87171' : 'linear-gradient(90deg,#F59E0B,#06B6D4)'
        }} />
    </div>
  );
}

interface Props { onBack: () => void }

export default function CookingView({ onBack }: Props) {
  const [batches, setBatches] = useState<Batch[]>([
    { id: 1, name: 'Trân châu đen', qty: 5, unit: 'kg', startTime: new Date(Date.now() - 18 * 60000).toISOString(), duration: 25, shelfLife: 240, status: 'cooking', note: 'Mẻ sáng' },
    { id: 2, name: 'Kem phô mai', qty: 3, unit: 'hộp', startTime: new Date(Date.now() - 90 * 60000).toISOString(), duration: 15, shelfLife: 240, status: 'done', note: '' },
    { id: 3, name: 'Thạch dừa', qty: 2, unit: 'kg', startTime: new Date(Date.now() + 10 * 60000).toISOString(), duration: 20, shelfLife: 240, status: 'pending', note: 'Chờ nguyên liệu' },
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: '', qty: 1, unit: 'kg', duration: 20, shelfLife: 240, note: '' });

  const openAddForm = () => {
    setEditingId(null);
    setForm({ name: '', qty: 1, unit: 'kg', duration: 20, shelfLife: 240, note: '' });
    setShowForm(true);
  };

  const openEditForm = (batch: Batch) => {
    setEditingId(batch.id);
    setForm({
      name: batch.name,
      qty: batch.qty,
      unit: batch.unit,
      duration: batch.duration,
      shelfLife: batch.shelfLife || 240,
      note: batch.note
    });
    setShowForm(true);
  };

  const handleSave = () => {
    if (!form.name) return;

    if (editingId) {
      // Sửa mẻ
      setBatches(prev => prev.map(b => b.id === editingId ? { ...b, ...form } : b));
    } else {
      // Tạo mẻ mới
      setBatches(prev => [...prev, {
        id: Date.now(),
        ...form,
        startTime: new Date().toISOString(),
        status: 'cooking',
      }]);
    }
    setShowForm(false);
  };

  const deleteBatch = (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa mẻ này không?')) {
      setBatches(prev => prev.filter(b => b.id !== id));
    }
  };

  const updateStatus = (id: number, status: Status) => {
    setBatches(prev => prev.map(b => b.id === id ? { ...b, status } : b));
  };

  const counts = { pending: 0, cooking: 0, done: 0, expired: 0 };
  batches.forEach(b => counts[b.status]++);

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <header className="px-6 py-4 flex items-center gap-4 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>←</button>
        <div>
          <h1 className="font-black text-xl">👨‍🍳 Nấu BTP / Bán thành phẩm</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>Quản lý các mẻ nguyên liệu chế biến và hạn sử dụng</p>
        </div>
        <div className="flex-1" />
        <button onClick={openAddForm}
          className="px-4 py-2.5 rounded-xl text-sm font-bold"
          style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none', boxShadow: '0 4px 12px rgba(245,158,11,0.25)' }}>
          + Tạo mẻ mới
        </button>
      </header>

      <div className="flex-1 overflow-auto p-6 flex flex-col gap-6">
        {/* Stats Row */}
        <div className="grid grid-cols-4 gap-4">
          {(Object.entries(statusLabel) as [Status, string][]).map(([k, label]) => (
            <div key={k} className="rounded-2xl p-4"
              style={{ background: 'var(--card)', border: `1px solid ${statusColor[k].bg}` }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: statusColor[k].text }}>{label}</p>
              <p className="text-3xl font-black mt-1" style={{ color: statusColor[k].text }}>{counts[k]}</p>
            </div>
          ))}
        </div>

        {/* Batch Cards */}
        <div className="grid grid-cols-3 gap-4">
          {batches.map(b => {
            const elapsedMinutes = Math.max(0, (Date.now() - new Date(b.startTime).getTime()) / 60000);
            
            // Tính thời gian sử dụng còn lại (tính từ khi hoàn thành)
            const shelfLife = b.shelfLife || 240;
            const timeCookingEnded = b.duration; // Thời gian nấu hoàn thành
            const remainingUseMinutes = Math.max(0, (timeCookingEnded + shelfLife) - elapsedMinutes);
            const remainingHours = Math.floor(remainingUseMinutes / 60);
            const remainingMins = Math.ceil(remainingUseMinutes % 60);

            return (
              <div key={b.id} className="rounded-2xl p-5 flex flex-col gap-3"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-black text-base">{b.name}</p>
                    <p className="text-sm font-semibold mt-0.5" style={{ color: '#94A3B8' }}>
                      {b.qty} {b.unit} · Nấu {b.duration} phút
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold"
                      style={{ background: statusColor[b.status].bg, color: statusColor[b.status].text }}>
                      {statusLabel[b.status]}
                    </span>
                  </div>
                </div>

                <Progress startTime={b.startTime} duration={b.duration} shelfLife={b.shelfLife} status={b.status} />

                <div className="grid grid-cols-2 gap-2 text-xs" style={{ color: '#64748B' }}>
                  <div>Nấu từ: <span className="font-semibold" style={{ color: '#94A3B8' }}>{timeAgo(b.startTime)}</span></div>
                  
                  {/* Hiển thị thời gian sử dụng còn lại khi đã nấu xong */}
                  {b.status === 'done' && (
                    <div>Hạn sử dụng còn: <span className="font-mono-data font-bold" style={{ color: '#10B981' }}>
                      {remainingHours > 0 ? `${remainingHours}h ` : ''}{remainingMins} phút
                    </span></div>
                  )}

                  {b.status === 'cooking' && (
                    <div>Còn nấu: <span className="font-mono-data font-bold" style={{ color: '#06B6D4' }}>
                      {Math.ceil(Math.max(0, b.duration - elapsedMinutes))} phút
                    </span></div>
                  )}
                </div>

                {b.note && <p className="text-xs rounded-lg px-3 py-2" style={{ background: 'var(--muted)', color: '#94A3B8' }}>{b.note}</p>}

                {/* Các nút hành động */}
                <div className="flex items-center gap-2 mt-1">
                  {b.status === 'pending' && (
                    <button onClick={() => updateStatus(b.id, 'cooking')}
                      className="flex-1 py-2 rounded-xl text-xs font-bold"
                      style={{ background: 'rgba(6,182,212,0.12)', color: '#06B6D4', border: '1px solid rgba(6,182,212,0.25)' }}>
                      ▶ Bắt đầu nấu
                    </button>
                  )}
                  {b.status === 'cooking' && (
                    <button onClick={() => updateStatus(b.id, 'done')}
                      className="flex-1 py-2 rounded-xl text-xs font-bold"
                      style={{ background: 'rgba(16,185,129,0.12)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)' }}>
                      ✓ Hoàn thành
                    </button>
                  )}
                  {(b.status === 'done' || b.status === 'cooking') && (
                    <button onClick={() => updateStatus(b.id, 'expired')}
                      className="py-2 px-3 rounded-xl text-xs font-bold"
                      style={{ background: 'rgba(248,113,113,0.08)', color: '#F87171', border: '1px solid rgba(248,113,113,0.2)' }}>
                      Hết hạn
                    </button>
                  )}

                  {/* Nút Sửa */}
                  <button onClick={() => openEditForm(b)}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-xs"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}
                    title="Chỉnh sửa">✏️</button>

                  {/* Nút Xóa */}
                  <button onClick={() => deleteBatch(b.id)}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-xs"
                    style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)', color: '#F87171' }}
                    title="Xóa mẻ">🗑️</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Form Dialog (Dùng chung cho Tạo mới & Sửa) */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-96 rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{editingId ? 'Chỉnh sửa mẻ' : 'Tạo mẻ mới'}</h3>
              <button onClick={() => setShowForm(false)} style={{ color: '#94A3B8' }}>✕</button>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Bán thành phẩm</label>
              <select value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                <option value="">-- Chọn BTP --</option>
                {btpOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Số lượng</label>
                <input type="number" value={form.qty} onChange={e => setForm(f => ({ ...f, qty: Number(e.target.value) }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Đơn vị</label>
                <select value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                  {['kg', 'lít', 'hộp', 'gói', 'cái'].map(u => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Thời gian nấu (phút)</label>
                <input type="number" value={form.duration} onChange={e => setForm(f => ({ ...f, duration: Number(e.target.value) }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Hạn dùng (phút)</label>
                <input type="number" value={form.shelfLife} onChange={e => setForm(f => ({ ...f, shelfLife: Number(e.target.value) }))}
                  placeholder=" Mặc định 240 phút"
                  className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Ghi chú</label>
              <input type="text" value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))}
                placeholder="Tùy chọn..."
                className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
            </div>
            <div className="flex gap-3 mt-2">
              <button onClick={() => setShowForm(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>Hủy</button>
              <button onClick={handleSave}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none' }}>
                {editingId ? 'Cập nhật' : 'Tạo mẻ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}