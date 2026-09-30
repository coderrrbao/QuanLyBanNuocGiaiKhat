import { useState } from 'react';

type CancelType = 'product' | 'ingredient' | 'semiFinished';

interface CancelRecord {
  id: number;
  type: CancelType;
  name: string;
  qty: number;
  unit: string;
  reason: string;
  note: string;
  createdAt: string;
  staff: string;
}

const REASONS = [
  'Hết hạn sử dụng',
  'Đổ vỡ / rơi vãi',
  'Lỗi pha chế',
  'Không đạt chất lượng',
  'Hư hỏng do bảo quản',
  'Khác'
];

const PRODUCTS = ['Trà Sữa Trân Châu', 'Trà Sữa Matcha', 'Trà Đào Cam Sả', 'Cà Phê Sữa Đá', 'Đá Xay Dâu Tây'];
const INGREDIENTS = ['Sữa tươi', 'Đường cát', 'Thạch dừa', 'Trà ô long', 'Bột trà xanh Matcha'];
const semiFinished = ['Trân châu đen (nấu)', 'Trân châu trắng (nấu)', 'Kem phô mai', 'Pudding trứng', 'Sốt caramel'];

const typeConfig: Record<CancelType, { label: string; unit: string; list: string[]; bg: string; text: string }> = {
  product: { label: 'Sản phẩm', unit: 'ly', list: PRODUCTS, bg: 'rgba(6,182,212,0.12)', text: '#06B6D4' },
  ingredient: { label: 'Nguyên liệu', unit: 'kg', list: INGREDIENTS, bg: 'rgba(245,158,11,0.12)', text: '#F59E0B' },
  semiFinished: { label: 'Bán thành phẩm', unit: 'kg', list: semiFinished, bg: 'rgba(16,185,129,0.12)', text: '#10B981' },
};

const INIT: CancelRecord[] = [
  { id: 1, type: 'semiFinished', name: 'Trân châu đen (nấu)', qty: 0.5, unit: 'kg', reason: 'Hết hạn sử dụng', note: 'Hết hạn ngày 15/1', createdAt: '2024-01-15 08:30', staff: 'Minh Anh' },
  { id: 2, type: 'product', name: 'Trà Sữa Matcha', qty: 2, unit: 'ly', reason: 'Lỗi pha chế', note: 'Sai tỉ lệ đường', createdAt: '2024-01-15 10:15', staff: 'Tuấn Khải' },
  { id: 3, type: 'ingredient', name: 'Sữa tươi', qty: 1.5, unit: 'lít', reason: 'Đổ vỡ / rơi vãi', note: '', createdAt: '2024-01-14 14:00', staff: 'Minh Anh' },
  { id: 4, type: 'product', name: 'Cà Phê Sữa Đá', qty: 1, unit: 'ly', reason: 'Không đạt chất lượng', note: 'Khách trả lại', createdAt: '2024-01-13 16:45', staff: 'Lan Phương' },
];

interface Props { onBack: () => void }

export default function CancellationView({ onBack }: Props) {
  const [records, setRecords] = useState<CancelRecord[]>(INIT);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    type: 'product' as CancelType,
    name: '',
    qty: 1,
    unit: typeConfig.product.unit,
    reason: REASONS[0],
    note: ''
  });
  const [filter, setFilter] = useState<'all' | CancelType>('all');

  const filtered = records.filter(r => filter === 'all' || r.type === filter);

  const addRecord = () => {
    if (!form.name) return;
    setRecords(prev => [{
      id: Date.now(),
      ...form,
      createdAt: new Date().toLocaleString('vi-VN').replace(',', ''),
      staff: 'Minh Anh',
    }, ...prev]);
    setShowForm(false);
    setForm({ type: 'product', name: '', qty: 1, unit: typeConfig.product.unit, reason: REASONS[0], note: '' });
  };

  const handleTypeChange = (newType: CancelType) => {
    setForm(f => ({
      ...f,
      type: newType,
      name: '',
      unit: typeConfig[newType].unit
    }));
  };

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <header className="px-6 py-4 flex items-center gap-4 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack} className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>←</button>
        <div>
          <h1 className="font-black text-xl">🗑️ Quản lý Hủy</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>Ghi nhận hủy Sản phẩm, Nguyên liệu & Bán thành phẩm</p>
        </div>
        <div className="flex-1" />
        <button onClick={() => setShowForm(true)}
          className="px-4 py-2.5 rounded-xl text-sm font-bold"
          style={{ background: 'linear-gradient(135deg,#F87171,#EF4444)', color: '#fff', border: 'none', boxShadow: '0 4px 12px rgba(248,113,113,0.25)' }}>
          + Ghi nhận hủy
        </button>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
        {/* Summary Cards */}
        <div className="grid grid-cols-4 gap-4 shrink-0">
          {[
            { label: 'Tổng hủy', value: records.length, color: '#F87171', icon: '🗑️' },
            { label: 'Sản phẩm hủy', value: records.filter(r => r.type === 'product').length, color: '#06B6D4', icon: '🧋' },
            { label: 'Nguyên liệu hủy', value: records.filter(r => r.type === 'ingredient').length, color: '#F59E0B', icon: '📦' },
            { label: 'Bán thành phẩm hủy', value: records.filter(r => r.type === 'semiFinished').length, color: '#10B981', icon: '👨‍🍳' },
          ].map(s => (
            <div key={s.label} className="rounded-2xl p-4 flex items-center gap-4"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
                style={{ background: `${s.color}15` }}>{s.icon}</div>
              <div>
                <p className="text-xs font-semibold" style={{ color: '#64748B' }}>{s.label}</p>
                <p className="text-2xl font-black font-mono-data" style={{ color: s.color }}>{s.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2 shrink-0">
          {[
            { k: 'all', l: 'Tất cả' },
            { k: 'product', l: 'Sản phẩm' },
            { k: 'ingredient', l: 'Nguyên liệu' },
            { k: 'semiFinished', l: 'Bán thành phẩm' }
          ].map(t => (
            <button key={t.k} onClick={() => setFilter(t.k as typeof filter)}
              className="px-4 py-2 rounded-xl text-sm font-bold"
              style={{
                background: filter === t.k ? 'rgba(248,113,113,0.15)' : 'var(--card)',
                color: filter === t.k ? '#F87171' : '#94A3B8',
                border: `1px solid ${filter === t.k ? 'rgba(248,113,113,0.4)' : 'var(--border)'}`
              }}>
              {t.l}
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto rounded-2xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['Thời gian', 'Loại', 'Tên', 'Số lượng', 'Lý do', 'Ghi chú', 'Nhân viên'].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-bold text-xs uppercase tracking-widest" style={{ color: '#64748B' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(r => {
                const conf = typeConfig[r.type];
                return (
                  <tr key={r.id} style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td className="px-4 py-3 font-mono-data text-xs" style={{ color: '#64748B' }}>{r.createdAt}</td>
                    <td className="px-4 py-3">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold"
                        style={{ background: conf.bg, color: conf.text }}>
                        {conf.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold">{r.name}</td>
                    <td className="px-4 py-3 font-mono-data font-bold" style={{ color: '#F87171' }}>{r.qty} {r.unit}</td>
                    <td className="px-4 py-3 text-sm" style={{ color: '#94A3B8' }}>{r.reason}</td>
                    <td className="px-4 py-3 text-xs" style={{ color: '#64748B' }}>{r.note || '—'}</td>
                    <td className="px-4 py-3 text-sm font-semibold">{r.staff}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Dialog */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-96 rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">Ghi nhận hủy</h3>
              <button onClick={() => setShowForm(false)} style={{ color: '#94A3B8' }}>✕</button>
            </div>

            {/* Combobox Chọn Loại */}
            <div>
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Loại hủy</label>
              <select value={form.type} onChange={e => handleTypeChange(e.target.value as CancelType)}
                className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none font-bold"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                <option value="product">Sản phẩm</option>
                <option value="ingredient">Nguyên liệu</option>
                <option value="semiFinished">Bán thành phẩm</option>
              </select>
            </div>

            {/* Combobox Chọn Tên tương ứng */}
            <div>
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Tên đối tượng</label>
              <select value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                <option value="">-- Chọn {typeConfig[form.type].label.toLowerCase()} --</option>
                {typeConfig[form.type].list.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Số lượng</label>
                <input type="number" min={0} step={0.1} value={form.qty}
                  onChange={e => setForm(f => ({ ...f, qty: Number(e.target.value) }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Đơn vị</label>
                <input type="text" value={form.unit}
                  onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Lý do</label>
              <select value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))}
                className="w-full mt-1 px-4 py-2.5 rounded-xl text-sm outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}>
                {REASONS.map(r => <option key={r}>{r}</option>)}
              </select>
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
              <button onClick={addRecord}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'linear-gradient(135deg,#F87171,#EF4444)', color: '#fff', border: 'none' }}>Xác nhận hủy</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}