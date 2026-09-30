import { useState, useRef, useEffect } from 'react';

interface Item {
  id: number;
  name: string;
  unit: string;
  qty: number;
  price: number;
  updatedAt: string;
  category: string;
}

interface ImportItem {
  id: number;
  name: string;
  unit: string;
  importQty: number;
  currentQty: number;
}

const INIT: Item[] = [
  { id: 1, name: 'Trân châu đen', unit: 'kg', qty: 12.5, price: 45000, updatedAt: '2024-01-15', category: 'Topping' },
  { id: 2, name: 'Bột trà xanh Matcha', unit: 'hộp', qty: 8, price: 180000, updatedAt: '2024-01-14', category: 'Nguyên liệu' },
  { id: 3, name: 'Sữa tươi không đường', unit: 'lít', qty: 42, price: 28000, updatedAt: '2024-01-15', category: 'Nguyên liệu' },
  { id: 4, name: 'Đường cát trắng', unit: 'kg', qty: 25, price: 18000, updatedAt: '2024-01-13', category: 'Nguyên liệu' },
  { id: 5, name: 'Thạch dừa', unit: 'kg', qty: 6, price: 32000, updatedAt: '2024-01-14', category: 'Topping' },
  { id: 6, name: 'Trà ô long', unit: 'kg', qty: 3.2, price: 220000, updatedAt: '2024-01-12', category: 'Nguyên liệu' },
  { id: 7, name: 'Kem phô mai', unit: 'hộp', qty: 15, price: 95000, updatedAt: '2024-01-15', category: 'Topping' },
  { id: 8, name: 'Cốc nhựa 700ml', unit: 'cái', qty: 500, price: 1200, updatedAt: '2024-01-11', category: 'Bao bì' },
];

const managerPin = '1234';

function Dot3Menu({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(o => !o)}
        className="w-8 h-8 rounded-lg flex items-center justify-center text-lg"
        style={{ color: '#94A3B8', background: 'transparent' }}
        onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
        ⋯
      </button>
      {open && (
        <div className="absolute right-0 top-9 w-36 rounded-xl overflow-hidden z-20"
          style={{ background: '#1a1d2e', border: '1px solid var(--border)', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          <button onClick={() => { onEdit(); setOpen(false); }}
            className="w-full text-left px-4 py-2.5 text-sm font-semibold flex items-center gap-2"
            style={{ color: 'var(--foreground)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            ✏️ Sửa
          </button>
          <button onClick={() => { onDelete(); setOpen(false); }}
            className="w-full text-left px-4 py-2.5 text-sm font-semibold flex items-center gap-2"
            style={{ color: '#F87171' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(248,113,113,0.08)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            🗑️ Xóa hàng
          </button>
        </div>
      )}
    </div>
  );
}

interface Props { onBack: () => void; }

export default function InventoryView({ onBack }: Props) {
  const [items, setItems] = useState<Item[]>(INIT);
  const [search, setSearch] = useState('');
  const [editItem, setEditItem] = useState<Item | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<Item>>({});

  // PIN & POS Import State
  const [showPinModal, setShowPinModal] = useState(false);
  const [showImportPosModal, setShowImportPosModal] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Giỏ hàng nhập kho (POS Style)
  const [importCart, setImportCart] = useState<ImportItem[]>([]);
  const [importSearch, setImportSearch] = useState('');
  const [importNote, setImportNote] = useState('');

  const filtered = items.filter(i =>
    i.name.toLowerCase().includes(search.toLowerCase()) ||
    i.category.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm({ unit: 'kg', category: 'Nguyên liệu', qty: 0, price: 0 });
    setEditItem(null);
    setShowForm(true);
  };

  const openEdit = (item: Item) => {
    setForm({ ...item });
    setEditItem(item);
    setShowForm(true);
  };

  const saveForm = () => {
    if (!form.name) return;
    const now = new Date().toISOString().split('T')[0];
    if (editItem) {
      setItems(prev => prev.map(i => i.id === editItem.id ? { ...i, ...form, updatedAt: now } as Item : i));
    } else {
      setItems(prev => [...prev, { ...form, id: Date.now(), updatedAt: now } as Item]);
    }
    setShowForm(false);
  };

  const deleteItem = (id: number) => {
    if (confirm('Bạn có chắc chắn muốn xóa mặt hàng này khỏi kho?')) {
      setItems(prev => prev.filter(i => i.id !== id));
    }
  };

  // Mở PIN Modal
  const handleOpenImportRequest = () => {
    setPinInput('');
    setPinError('');
    setShowPinModal(true);
  };

  // Xác nhận PIN
  const verifyPinForImport = () => {
    if (pinInput === managerPin) {
      setShowPinModal(false);
      setImportCart([]);
      setImportSearch('');
      setImportNote('');
      setShowImportPosModal(true);
    } else {
      setPinError('Mã PIN Quản lý không đúng!');
    }
  };

  // Thêm món vào giỏ nhập kho
  const addToImportCart = (item: Item) => {
    setImportCart(prev => {
      const ex = prev.find(i => i.id === item.id);
      if (ex) {
        return prev.map(i => i.id === item.id ? { ...i, importQty: i.importQty + 1 } : i);
      }
      return [...prev, { id: item.id, name: item.name, unit: item.unit, currentQty: item.qty, importQty: 10 }];
    });
  };

  // Thay đổi số lượng trong giỏ nhập kho
  const updateImportQty = (id: number, delta: number) => {
    setImportCart(prev => prev.map(i => {
      if (i.id === id) {
        const newQty = Math.max(1, i.importQty + delta);
        return { ...i, importQty: newQty };
      }
      return i;
    }));
  };

  // Xóa món khỏi giỏ
  const removeFromImportCart = (id: number) => {
    setImportCart(prev => prev.filter(i => i.id !== id));
  };

  // Xác nhận tạo yêu cầu nhập kho
  const confirmImportRequest = () => {
    if (importCart.length === 0) return;
    alert(`Đã gửi yêu cầu nhập kho thành công cho ${importCart.length} mặt hàng!`);
    setShowImportPosModal(false);
  };

  const lowStock = items.filter(i => i.qty < 10).length;
  const filteredImportItems = items.filter(i => i.name.toLowerCase().includes(importSearch.toLowerCase()));

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      {/* Header */}
      <header className="px-6 py-4 flex items-center gap-4 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <button onClick={onBack}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
          ←
        </button>
        <div>
          <h1 className="font-black text-xl">📦 Quản lý Kho</h1>
          <p className="text-xs" style={{ color: '#94A3B8' }}>
            {items.length} mặt hàng · {lowStock > 0 && <span style={{ color: '#F87171' }}>{lowStock} sắp hết hàng</span>}
          </p>
        </div>
        <div className="flex-1" />

        <button onClick={handleOpenImportRequest}
          className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2"
          style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid #06B6D4', color: '#06B6D4' }}>
          📥 Yêu cầu nhập kho
        </button>

        <button onClick={openAdd}
          className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2"
          style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none', boxShadow: '0 4px 12px rgba(245,158,11,0.25)' }}>
          + Thêm hàng
        </button>
      </header>

      <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
        {/* Search */}
        <div className="relative w-72">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: '#94A3B8' }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Tìm kiếm hàng hóa..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto rounded-2xl" style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                {['#', 'Tên hàng hóa', 'Danh mục', 'ĐVT', 'Tồn kho', 'Đơn giá', 'Ngày cập nhật', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left font-bold text-xs uppercase tracking-widest"
                    style={{ color: '#64748B', background: 'var(--card)' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => (
                <tr key={item.id}
                  style={{ borderBottom: '1px solid var(--border)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--muted)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                  <td className="px-4 py-3 font-mono-data text-xs" style={{ color: '#64748B' }}>{idx + 1}</td>
                  <td className="px-4 py-3 font-bold">{item.name}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-lg text-xs font-semibold"
                      style={{
                        background: item.category === 'Topping' ? 'rgba(6,182,212,0.12)' : item.category === 'Bao bì' ? 'rgba(16,185,129,0.12)' : 'rgba(245,158,11,0.12)',
                        color: item.category === 'Topping' ? '#06B6D4' : item.category === 'Bao bì' ? '#10B981' : '#F59E0B'
                      }}>
                      {item.category}
                    </span>
                  </td>
                  <td className="px-4 py-3" style={{ color: '#94A3B8' }}>{item.unit}</td>
                  <td className="px-4 py-3 font-mono-data font-bold"
                    style={{ color: item.qty < 5 ? '#F87171' : item.qty < 10 ? '#FBBF24' : '#10B981' }}>
                    {item.qty}
                  </td>
                  <td className="px-4 py-3 font-mono-data font-semibold" style={{ color: 'var(--primary)' }}>
                    {item.price.toLocaleString('vi-VN')}đ
                  </td>
                  <td className="px-4 py-3 font-mono-data text-xs" style={{ color: '#64748B' }}>{item.updatedAt}</td>
                  <td className="px-4 py-3">
                    <Dot3Menu onEdit={() => openEdit(item)} onDelete={() => deleteItem(item.id)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal Thêm/Sửa Hàng Hóa */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-96 rounded-2xl p-6 flex flex-col gap-4"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{editItem ? 'Sửa hàng hóa' : 'Thêm hàng mới'}</h3>
              <button onClick={() => setShowForm(false)} style={{ color: '#94A3B8' }}>✕</button>
            </div>
            {[
              { label: 'Tên hàng hóa', key: 'name', type: 'text' },
              { label: 'Danh mục', key: 'category', type: 'text' },
              { label: 'Đơn vị tính', key: 'unit', type: 'text' },
              { label: 'Số lượng', key: 'qty', type: 'number' },
              { label: 'Đơn giá (đ)', key: 'price', type: 'number' },
            ].map(field => (
              <div key={field.key}>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>{field.label}</label>
                <input type={field.type}
                  value={(form as Record<string, unknown>)[field.key] as string ?? ''}
                  onChange={e => setForm(f => ({ ...f, [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value }))}
                  className="w-full mt-1 px-4 py-2.5 rounded-xl outline-none text-sm"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
              </div>
            ))}
            <div className="flex gap-3 mt-2">
              <button onClick={() => setShowForm(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
                Hủy
              </button>
              <button onClick={saveForm}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none' }}>
                Lưu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup PIN Quản lý */}
      {showPinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-80 rounded-2xl p-6 flex flex-col gap-4 text-center"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            <div className="w-12 h-12 rounded-full mx-auto flex items-center justify-center text-xl"
              style={{ background: 'rgba(6,182,212,0.15)', color: '#06B6D4' }}>
              🔒
            </div>
            <div>
              <h3 className="font-black text-lg">Yêu cầu quyền Quản lý</h3>
              <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>
                Vui lòng nhập mã PIN quản lý để tạo yêu cầu nhập kho
              </p>
            </div>

            <div>
              <input
                type="password"
                maxLength={6}
                placeholder="Mã PIN (Mặc định: 1234)"
                value={pinInput}
                onChange={e => {
                  setPinInput(e.target.value);
                  setPinError('');
                }}
                className="w-full text-center px-4 py-3 rounded-xl font-mono-data text-lg font-bold outline-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
              />
              {pinError && <p className="text-xs font-semibold mt-1" style={{ color: '#F87171' }}>{pinError}</p>}
            </div>

            <div className="flex gap-2">
              <button onClick={() => setShowPinModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
                Hủy
              </button>
              <button onClick={verifyPinForImport}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                style={{ background: '#06B6D4', color: '#FFF', border: 'none' }}>
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup Yêu cầu Nhập kho kiểu POS */}
      {showImportPosModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(6px)' }}>
          <div className="w-[850px] h-[550px] rounded-2xl flex flex-col overflow-hidden"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.6)' }}>
            
            {/* Modal Header */}
            <div className="px-6 py-4 flex items-center justify-between shrink-0"
              style={{ borderBottom: '1px solid var(--border)', background: 'var(--muted)' }}>
              <div className="flex items-center gap-2">
                <span className="text-xl">📥</span>
                <h3 className="font-black text-lg">Yêu cầu nhập kho hàng hóa</h3>
              </div>
              <button onClick={() => setShowImportPosModal(false)} style={{ color: '#94A3B8', fontSize: '20px' }}>✕</button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 flex overflow-hidden">
              
              {/* Bên trái: Danh sách mặt hàng kho */}
              <div className="flex-1 flex flex-col p-4 gap-3 border-r" style={{ borderColor: 'var(--border)' }}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs" style={{ color: '#94A3B8' }}>🔍</span>
                  <input
                    value={importSearch}
                    onChange={e => setImportSearch(e.target.value)}
                    placeholder="Tìm mặt hàng để nhập..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl text-xs outline-none"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                  />
                </div>

                <div className="flex-1 overflow-y-auto grid grid-cols-2 gap-2 content-start pr-1">
                  {filteredImportItems.map(item => (
                    <button key={item.id} onClick={() => addToImportCart(item)}
                      className="p-3 rounded-xl flex flex-col text-left transition-transform active:scale-95"
                      style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                      <span className="font-bold text-sm truncate">{item.name}</span>
                      <span className="text-xs mt-1" style={{ color: '#94A3B8' }}>
                        Tồn: <span className="font-mono-data font-bold" style={{ color: '#06B6D4' }}>{item.qty} {item.unit}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bên phải: Giỏ mặt hàng cần nhập (POS Style) */}
              <div className="w-96 flex flex-col p-4 gap-3" style={{ background: 'var(--card)' }}>
                <div className="flex items-center justify-between shrink-0">
                  <span className="font-bold text-sm">📋 Danh sách đề xuất</span>
                  <span className="text-xs font-mono-data" style={{ color: '#94A3B8' }}>{importCart.length} mặt hàng</span>
                </div>

                {/* List items */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {importCart.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-40 gap-2">
                      <span className="text-3xl">📥</span>
                      <p className="text-xs">Chưa chọn mặt hàng nào.<br />Click danh sách bên trái để thêm.</p>
                    </div>
                  )}

                  {importCart.map(i => (
                    <div key={i.id} className="p-3 rounded-xl flex flex-col gap-2"
                      style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-sm">{i.name}</span>
                        <button onClick={() => removeFromImportCart(i.id)} className="text-xs" style={{ color: '#F87171' }}>✕</button>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-xs" style={{ color: '#94A3B8' }}>
                          Hiện có: {i.currentQty} {i.unit}
                        </span>

                        {/* Nút tăng/giảm số lượng */}
                        <div className="flex items-center gap-1">
                          <button onClick={() => updateImportQty(i.id, -1)}
                            className="w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center"
                            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>−</button>
                          
                          <input type="number" min={1} value={i.importQty}
                            onChange={e => {
                              const val = Number(e.target.value);
                              setImportCart(prev => prev.map(item => item.id === i.id ? { ...item, importQty: val } : item));
                            }}
                            className="w-12 text-center text-xs font-bold font-mono-data rounded-lg py-0.5 outline-none"
                            style={{ background: 'var(--card)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />

                          <button onClick={() => updateImportQty(i.id, 1)}
                            className="w-6 h-6 rounded-lg text-xs font-bold flex items-center justify-center"
                            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>+</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Note & Actions */}
                <div className="shrink-0 space-y-3 pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                  <input
                    type="text"
                    placeholder="Ghi chú phiếu nhập kho..."
                    value={importNote}
                    onChange={e => setImportNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl text-xs outline-none"
                    style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                  />

                  <div className="flex gap-2">
                    <button onClick={() => setShowImportPosModal(false)}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold"
                      style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>
                      Hủy
                    </button>
                    <button onClick={confirmImportRequest}
                      disabled={importCart.length === 0}
                      className="flex-1 py-2.5 rounded-xl text-xs font-bold transition-opacity"
                      style={{
                        background: '#06B6D4',
                        color: '#FFF',
                        border: 'none',
                        opacity: importCart.length === 0 ? 0.4 : 1,
                        cursor: importCart.length === 0 ? 'not-allowed' : 'pointer'
                      }}>
                      ✓ Xác nhận gửi
                    </button>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}