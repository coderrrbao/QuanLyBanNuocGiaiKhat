import { useState, useEffect, useRef } from 'react';

interface CartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
  size: string;
  ice: string;
  sugar: string;
  toppings: string[];
  img: string;
}

interface Drink {
  id: number;
  name: string;
  price: number;
  category: string;
  img: string;
}

interface Member {
  phone: string;
  name: string;
  rank: 'Đồng' | 'Bạc' | 'Vàng' | 'Kim Cương';
  discountPercent: number;
  points: number;
}

const CATEGORIES = ['Tất cả', 'Trà sữa', 'Trà trái cây', 'Cà phê', 'Đá xay', 'Nước ép'];

const DRINKS: Drink[] = [
  { id: 1, name: 'Trà Sữa Trân Châu', price: 35000, category: 'Trà sữa', img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop&auto=format' },
  { id: 2, name: 'Trà Sữa Matcha', price: 38000, category: 'Trà sữa', img: 'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=200&h=200&fit=crop&auto=format' },
  { id: 3, name: 'Trà Đào Cam Sả', price: 32000, category: 'Trà trái cây', img: 'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=200&h=200&fit=crop&auto=format' },
  { id: 4, name: 'Cà Phê Sữa Đá', price: 29000, category: 'Cà phê', img: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=200&h=200&fit=crop&auto=format' },
  { id: 5, name: 'Đá Xay Dâu Tây', price: 42000, category: 'Đá xay', img: 'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=200&h=200&fit=crop&auto=format' },
  { id: 6, name: 'Nước Ép Dưa Hấu', price: 28000, category: 'Nước ép', img: 'https://images.unsplash.com/photo-1534353473418-4cfa6c56fd38?w=200&h=200&fit=crop&auto=format' },
  { id: 7, name: 'Trà Sữa Khoai Môn', price: 36000, category: 'Trà sữa', img: 'https://images.unsplash.com/photo-1582653291997-079a1c04e5a1?w=200&h=200&fit=crop&auto=format' },
  { id: 8, name: 'Cà Phê Đen', price: 22000, category: 'Cà phê', img: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=200&h=200&fit=crop&auto=format' },
  { id: 9, name: 'Trà Chanh Leo', price: 30000, category: 'Trà trái cây', img: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=200&h=200&fit=crop&auto=format' },
  { id: 10, name: 'Đá Xay Oreo', price: 45000, category: 'Đá xay', img: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=200&h=200&fit=crop&auto=format' },
  { id: 11, name: 'Nước Ép Cam', price: 26000, category: 'Nước ép', img: 'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=200&h=200&fit=crop&auto=format' },
  { id: 12, name: 'Trà Sữa Dâu', price: 37000, category: 'Trà sữa', img: 'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=200&h=200&fit=crop&auto=format' },
];

const iceOptions = ['Bình thường', 'Ít đá', 'Nhiều đá', 'Không đá'];
const sugarOptions = ['100%', '75%', '50%', '25%', 'Không đường'];
const toppingOptions = [
  { name: 'Trân châu đen', price: 5000 },
  { name: 'Trân châu trắng', price: 5000 },
  { name: 'Thạch củ năng', price: 7000 },
  { name: 'Pudding trứng', price: 7000 },
  { name: 'Kem Cheese', price: 10000 },
];

// Danh sách thành viên mẫu
const MEMBERS: Member[] = [
  { phone: '0901234567', name: 'Nguyễn Văn A', rank: 'Bạc', discountPercent: 5, points: 150 },
  { phone: '0987654321', name: 'Trần Thị B', rank: 'Vàng', discountPercent: 10, points: 420 },
  { phone: '0912345678', name: 'Lê Văn C', rank: 'Kim Cương', discountPercent: 15, points: 980 },
];

// Danh sách mã giảm giá mẫu
const promoCodes: Record<string, { type: 'percent' | 'fixed'; value: number; label: string }> = {
  'KHUYENMAI10': { type: 'percent', value: 10, label: 'Giảm 10% đơn hàng' },
  'GIAM20K': { type: 'fixed', value: 20000, label: 'Giảm 20.000đ trực tiếp' },
  'SUMMER30': { type: 'percent', value: 30, label: 'Ưu đãi hè giảm 30%' },
};

interface Props {
  onNavigate: (view: string) => void;
  onLock: () => void;
  onTimekeeping?: () => void;
  onEndShift?: () => void;
}

function fmt(n: number) {
  return n.toLocaleString('vi-VN') + 'đ';
}

export default function POSView({ onNavigate, onLock, onTimekeeping, onEndShift }: Props) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [category, setCategory] = useState('Tất cả');
  const [page, setPage] = useState(0);
  const [time, setTime] = useState(new Date());
  const [selectedItem, setSelectedItem] = useState<CartItem | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [tempIce, setTempIce] = useState('Bình thường');
  const [tempSugar, setTempSugar] = useState('100%');
  const [tempToppings, setTempToppings] = useState<string[]>([]);
  const [showPayment, setShowPayment] = useState(false);
  const [payMethod, setPayMethod] = useState<'cash' | 'transfer'>('cash');
  const [cashInput, setCashInput] = useState('');

  // Discount & Member State
  const [showDiscount, setShowDiscount] = useState(false);
  const [phoneSearch, setPhoneSearch] = useState('');
  const [member, setMember] = useState<Member | null>(null);
  const [phoneError, setPhoneError] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; type: 'percent' | 'fixed'; value: number; label: string } | null>(null);
  const [promoError, setPromoError] = useState('');
  const [manualDiscount, setManualDiscount] = useState(0); // Giảm % trực tiếp

  // State menu 3 gạch
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = DRINKS.filter(d => category === 'Tất cả' || d.category === category);
  const pageSize = 8;
  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageDrinks = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const addToCart = (drink: Drink) => {
    setCart(prev => {
      const ex = prev.find(c => c.id === drink.id && c.ice === 'Bình thường' && c.sugar === '100%' && c.toppings.length === 0);
      if (ex) return prev.map(c => c.id === ex.id && c.ice === ex.ice && c.sugar === ex.sugar && c.toppings.length === 0 ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, { ...drink, qty: 1, size: 'M', ice: 'Bình thường', sugar: '100%', toppings: [] }];
    });
  };

  const removeFromCart = (idx: number) => setCart(prev => prev.filter((_, i) => i !== idx));

  const getItemPrice = (item: CartItem) => {
    const toppingCost = (item.toppings || []).reduce((sum, topName) => {
      const top = toppingOptions.find(t => t.name === topName);
      return sum + (top ? top.price : 0);
    }, 0);
    return item.price + toppingCost;
  };

  const subtotal = cart.reduce((s, c) => s + getItemPrice(c) * c.qty, 0);

  // Tính tiền giảm tốt nhất
  const memberDiscountAmt = member ? Math.round((subtotal * member.discountPercent) / 100) : 0;
  const promoDiscountAmt = appliedPromo
    ? appliedPromo.type === 'percent'
      ? Math.round((subtotal * appliedPromo.value) / 100)
      : appliedPromo.value
    : 0;
  const manualDiscountAmt = Math.round((subtotal * manualDiscount) / 100);

  // Chọn ra mức giảm cao nhất
  const discountAmt = Math.min(subtotal, Math.max(memberDiscountAmt, promoDiscountAmt, manualDiscountAmt));
  const total = Math.max(0, subtotal - discountAmt);

  const openOptions = (item: CartItem) => {
    setSelectedItem(item);
    setTempIce(item.ice);
    setTempSugar(item.sugar);
    setTempToppings(item.toppings || []);
    setShowOptions(true);
  };

  const toggleTopping = (topName: string) => {
    setTempToppings(prev =>
      prev.includes(topName) ? prev.filter(t => t !== topName) : [...prev, topName]
    );
  };

  const saveOptions = () => {
    if (!selectedItem) return;
    setCart(prev => prev.map((c, idx) =>
      cart.indexOf(selectedItem) === idx
        ? { ...c, ice: tempIce, sugar: tempSugar, toppings: tempToppings }
        : c
    ));
    setShowOptions(false);
  };

  const confirmPayment = () => {
    setCart([]);
    setMember(null);
    setAppliedPromo(null);
    setManualDiscount(0);
    setShowPayment(false);
    setCashInput('');
  };

  // Tra cứu thành viên
  const handleSearchMember = () => {
    const found = MEMBERS.find(m => m.phone === phoneSearch.trim());
    if (found) {
      setMember(found);
      setPhoneError('');
    } else {
      setMember(null);
      setPhoneError('Không tìm thấy thông tin hội viên!');
    }
  };

  // Áp dụng mã giảm giá
  const handleApplyPromo = () => {
    const code = promoCodeInput.trim().toUpperCase();
    if (promoCodes[code]) {
      setAppliedPromo({ code, ...promoCodes[code] });
      setPromoError('');
    } else {
      setAppliedPromo(null);
      setPromoError('Mã giảm giá không hợp lệ!');
    }
  };

  const menuItems = [
    { label: '📦 Kho', view: 'inventory' },
    { label: '👨‍🍳 Nấu BTP', view: 'cooking' },
    { label: '🗑️ Hủy', view: 'cancellation' },
    { label: '📊 Doanh thu', view: 'revenue' },
    { label: '🧾 Hóa đơn', view: 'invoice' },
  ];

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>

      {/* Top Bar */}
      <header className="flex items-center justify-between px-5 h-14 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        
        <div className="flex items-center gap-3">
          <div className="relative" ref={menuRef}>
            <button onClick={() => setShowMenu(!showMenu)}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-lg font-bold"
              style={{ background: showMenu ? 'var(--primary)' : 'var(--muted)', color: showMenu ? '#0B0E14' : 'var(--foreground)', border: '1px solid var(--border)' }}>
              ☰
            </button>

            {showMenu && (
              <div className="absolute top-11 left-0 w-48 rounded-xl py-2 z-50 flex flex-col gap-1 shadow-2xl"
                style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
                {menuItems.map(btn => (
                  <button key={btn.view}
                    onClick={() => {
                      onNavigate(btn.view);
                      setShowMenu(false);
                    }}
                    className="px-4 py-2 text-left text-xs font-semibold flex items-center gap-2 hover:bg-slate-700/40 transition-colors"
                    style={{ color: 'var(--foreground)' }}>
                    {btn.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-base"
            style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)' }}>🧋</div>
          <span className="font-black text-base tracking-tight">Trà Sữa Đài Loan</span>
        </div>

        <div className="font-mono-data text-sm font-medium" style={{ color: '#94A3B8' }}>
          {time.toLocaleTimeString('vi-VN')} · Thu ngân: Minh Anh
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">

        {/* Left: Cart */}
        <aside className="w-72 flex flex-col shrink-0"
          style={{ background: 'var(--card)', borderRight: '1px solid var(--border)' }}>
          <div className="px-4 py-3 flex items-center justify-between shrink-0"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <span className="font-bold text-sm">🧾 Hóa đơn #{String(Math.floor(Date.now() / 1000)).slice(-5)}</span>
            <span className="text-xs font-mono-data" style={{ color: '#94A3B8' }}>{cart.reduce((s, c) => s + c.qty, 0)} món</span>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
            {cart.length === 0 && (
              <div className="flex flex-col items-center justify-center h-32 gap-2">
                <span className="text-3xl opacity-30">🛒</span>
                <p className="text-xs" style={{ color: '#475569' }}>Chưa có món nào</p>
              </div>
            )}
            {cart.map((item, idx) => (
              <div key={idx}
                className="rounded-xl p-3 cursor-pointer select-none"
                style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
                onClick={() => openOptions(item)}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(245,158,11,0.4)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold truncate">{item.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>Đá: {item.ice} · Đường: {item.sugar}</p>
                    {item.toppings && item.toppings.length > 0 && (
                      <p className="text-xs mt-0.5 font-medium" style={{ color: '#F59E0B' }}>
                        + {item.toppings.join(', ')}
                      </p>
                    )}
                  </div>
                  <button onClick={e => { e.stopPropagation(); removeFromCart(idx); }}
                    className="text-xs w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                    style={{ color: '#F87171', background: 'rgba(248,113,113,0.1)' }}>✕</button>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <div className="flex items-center gap-1">
                    <button onClick={e => { e.stopPropagation(); setCart(prev => prev.map((c, i) => i === idx ? { ...c, qty: Math.max(1, c.qty - 1) } : c)); }}
                      className="w-6 h-6 rounded-lg text-sm font-bold flex items-center justify-center"
                      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>−</button>
                    <span className="font-mono-data text-sm font-bold w-6 text-center">{item.qty}</span>
                    <button onClick={e => { e.stopPropagation(); setCart(prev => prev.map((c, i) => i === idx ? { ...c, qty: c.qty + 1 } : c)); }}
                      className="w-6 h-6 rounded-lg text-sm font-bold flex items-center justify-center"
                      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>+</button>
                  </div>
                  <span className="font-mono-data text-sm font-bold" style={{ color: 'var(--primary)' }}>
                    {fmt(getItemPrice(item) * item.qty)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Totals */}
          <div className="shrink-0 px-4 py-3 space-y-1.5" style={{ borderTop: '1px solid var(--border)' }}>
            <div className="flex justify-between text-sm">
              <span style={{ color: '#94A3B8' }}>Tạm tính</span>
              <span className="font-mono-data">{fmt(subtotal)}</span>
            </div>
            {discountAmt > 0 && (
              <div className="flex justify-between text-sm">
                <span style={{ color: '#94A3B8' }}>Ưu đãi tốt nhất</span>
                <span className="font-mono-data" style={{ color: '#10B981' }}>−{fmt(discountAmt)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black" style={{ borderTop: '1px solid var(--border)', paddingTop: '8px' }}>
              <span>Tổng cộng</span>
              <span className="font-mono-data" style={{ color: 'var(--primary)' }}>{fmt(total)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="shrink-0 px-3 pb-3 flex gap-2">
            <button onClick={onLock}
              className="w-10 h-10 rounded-xl flex items-center justify-center text-base shrink-0"
              style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: '#94A3B8' }}>🔒</button>
            <button onClick={() => setShowDiscount(true)}
              className="flex-1 h-10 rounded-xl text-xs font-bold"
              style={{
                background: discountAmt > 0 ? 'rgba(16,185,129,0.15)' : 'var(--muted)',
                border: `1px solid ${discountAmt > 0 ? '#10B981' : 'var(--border)'}`,
                color: discountAmt > 0 ? '#10B981' : '#94A3B8'
              }}>
              {discountAmt > 0 ? `Đã giảm ${fmt(discountAmt)}` : '% Ưu đãi / TV'}
            </button>
            <button onClick={() => cart.length > 0 && setShowPayment(true)}
              className="flex-1 h-10 rounded-xl text-xs font-black"
              style={{
                background: cart.length > 0 ? 'linear-gradient(135deg,#F59E0B,#D97706)' : 'var(--muted)',
                color: cart.length > 0 ? '#0B0E14' : '#475569',
                border: 'none', cursor: cart.length > 0 ? 'pointer' : 'default',
                boxShadow: cart.length > 0 ? '0 4px 16px rgba(245,158,11,0.3)' : 'none'
              }}>
              Thanh toán
            </button>
          </div>
        </aside>

        {/* Right: Drink Menu */}
        <main className="flex-1 flex flex-col overflow-hidden p-4 gap-3">
          {/* Categories */}
          <div className="flex gap-2 shrink-0 overflow-x-auto pb-1">
            {CATEGORIES.map(cat => (
              <button key={cat}
                onClick={() => { setCategory(cat); setPage(0); }}
                className="px-4 py-2 rounded-xl text-sm font-bold whitespace-nowrap shrink-0"
                style={{
                  background: category === cat ? 'linear-gradient(135deg,#F59E0B,#D97706)' : 'var(--card)',
                  color: category === cat ? '#0B0E14' : '#94A3B8',
                  border: `1px solid ${category === cat ? 'transparent' : 'var(--border)'}`,
                  boxShadow: category === cat ? '0 4px 12px rgba(245,158,11,0.25)' : 'none'
                }}>
                {cat}
              </button>
            ))}
          </div>

          {/* Drink Grid */}
          <div className="flex-1 grid grid-cols-4 gap-3 overflow-y-auto content-start">
            {pageDrinks.map(drink => (
              <button key={drink.id} onClick={() => addToCart(drink)}
                className="rounded-2xl overflow-hidden flex flex-col active:scale-95 transition-transform"
                style={{ background: 'var(--card)', border: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left' }}>
                <div className="h-28 relative overflow-hidden" style={{ background: '#1a1d26' }}>
                  <img src={drink.img} alt={drink.name}
                    className="w-full h-full object-cover"
                    style={{ opacity: 0.9 }} />
                  <div className="absolute inset-0"
                    style={{ background: 'linear-gradient(to top, rgba(20,23,32,0.6) 0%, transparent 60%)' }} />
                </div>
                <div className="p-3">
                  <p className="text-sm font-bold leading-tight">{drink.name}</p>
                  <p className="text-xs mt-1 font-mono-data font-bold" style={{ color: 'var(--primary)' }}>
                    {fmt(drink.price)}
                  </p>
                </div>
              </button>
            ))}
          </div>

          {/* Bottom Bar: Pagination & Action Buttons */}
          <div className="flex items-center justify-between shrink-0 pt-2 px-1 w-full gap-4 overflow-hidden">
            <div className="flex-1 hidden md:block"></div>

            {/* Pagination */}
            {totalPages > 1 ? (
              <div className="flex items-center justify-center gap-2 shrink-0">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i)}
                    className="w-8 h-8 rounded-lg text-sm font-bold transition-colors"
                    style={{
                      background: page === i ? 'var(--primary)' : 'var(--card)',
                      color: page === i ? '#0B0E14' : '#94A3B8',
                      border: `1px solid ${page === i ? 'transparent' : 'var(--border)'}`
                    }}>
                    {i + 1}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex-1"></div>
            )}

            {/* Cụm nút góc dưới bên phải */}
            <div className="flex items-center justify-end gap-2 shrink-0 ml-auto">
              <button onClick={onTimekeeping || (() => onNavigate('timekeeping'))}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors shrink-0"
                style={{ background: 'rgba(6,182,212,0.15)', color: '#06B6D4', border: '1px solid #06B6D4' }}>
                ⏰ Chấm công
              </button>
              <button onClick={onEndShift || (() => onNavigate('endShift'))}
                className="px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors shrink-0"
                style={{ background: '#044E3A', color: '#10B981', border: '1px solid #059669' }}>
                📋 Kết ca
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Ice/Sugar/Topping Options Dialog */}
      {showOptions && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-[420px] max-h-[90vh] rounded-2xl p-6 flex flex-col gap-4 overflow-y-auto"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">{selectedItem.name}</h3>
              <button onClick={() => setShowOptions(false)} className="text-xl" style={{ color: '#94A3B8' }}>✕</button>
            </div>

            {/* Đá */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#94A3B8' }}>🧊 Đá</p>
              <div className="grid grid-cols-2 gap-2">
                {iceOptions.map(opt => (
                  <button key={opt} onClick={() => setTempIce(opt)}
                    className="py-2.5 rounded-xl text-sm font-bold"
                    style={{
                      background: tempIce === opt ? 'rgba(6,182,212,0.15)' : 'var(--muted)',
                      border: `1px solid ${tempIce === opt ? '#06B6D4' : 'var(--border)'}`,
                      color: tempIce === opt ? '#06B6D4' : '#94A3B8'
                    }}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Đường */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#94A3B8' }}>🍬 Đường</p>
              <div className="grid grid-cols-3 gap-2">
                {sugarOptions.map(opt => (
                  <button key={opt} onClick={() => setTempSugar(opt)}
                    className="py-2.5 rounded-xl text-sm font-bold"
                    style={{
                      background: tempSugar === opt ? 'rgba(245,158,11,0.15)' : 'var(--muted)',
                      border: `1px solid ${tempSugar === opt ? 'var(--primary)' : 'var(--border)'}`,
                      color: tempSugar === opt ? 'var(--primary)' : '#94A3B8'
                    }}>
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {/* Topping */}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#94A3B8' }}>🧋 Topping</p>
              <div className="grid grid-cols-2 gap-2">
                {toppingOptions.map(top => {
                  const isSelected = tempToppings.includes(top.name);
                  return (
                    <button key={top.name} onClick={() => toggleTopping(top.name)}
                      className="py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-between"
                      style={{
                        background: isSelected ? 'rgba(16,185,129,0.15)' : 'var(--muted)',
                        border: `1px solid ${isSelected ? '#10B981' : 'var(--border)'}`,
                        color: isSelected ? '#10B981' : '#94A3B8'
                      }}>
                      <span>{top.name}</span>
                      <span className="font-mono-data opacity-80">+{fmt(top.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button onClick={saveOptions}
              className="w-full h-12 rounded-xl font-black text-base mt-2 shrink-0"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none', boxShadow: '0 4px 16px rgba(245,158,11,0.3)' }}>
              Xác nhận
            </button>
          </div>
        </div>
      )}

      {/* POPUP DISCOUNT & THÀNH VIÊN */}
      {showDiscount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-[480px] max-h-[90vh] rounded-2xl p-6 flex flex-col gap-5 overflow-y-auto"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            
            <div className="flex items-center justify-between shrink-0">
              <h3 className="font-black text-lg">🎁 Khuyến mãi & Thành viên</h3>
              <button onClick={() => setShowDiscount(false)} className="text-xl" style={{ color: '#94A3B8' }}>✕</button>
            </div>

            {/* Section 1: Check Thành viên theo SĐT */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>👤 Tra cứu hội viên (SĐT)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nhập SĐT (Mẫu: 0901234567, 0987654321)"
                  value={phoneSearch}
                  onChange={e => setPhoneSearch(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none font-mono-data"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                />
                <button onClick={handleSearchMember}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold"
                  style={{ background: 'rgba(6,182,212,0.15)', border: '1px solid #06B6D4', color: '#06B6D4' }}>
                  Tìm kiếm
                </button>
              </div>

              {phoneError && <p className="text-xs font-semibold" style={{ color: '#F87171' }}>{phoneError}</p>}

              {member && (
                <div className="p-3 rounded-xl flex items-center justify-between"
                  style={{ background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)' }}>
                  <div>
                    <p className="font-bold text-sm" style={{ color: '#06B6D4' }}>{member.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>
                      Hạng: <span className="font-bold text-amber-400">{member.rank}</span> · Điểm tích lũy: <span className="font-mono-data">{member.points} pt</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold" style={{ background: 'rgba(16,185,129,0.2)', color: '#10B981' }}>
                      Giảm {member.discountPercent}%
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Section 2: Mã giảm giá (Promo Code) */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>🎟️ Nhập mã giảm giá (Voucher)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Mã KM (Mẫu: KHUYENMAI10, GIAM20K)"
                  value={promoCodeInput}
                  onChange={e => setPromoCodeInput(e.target.value)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none font-mono-data uppercase"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                />
                <button onClick={handleApplyPromo}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold"
                  style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid var(--primary)', color: 'var(--primary)' }}>
                  Áp dụng
                </button>
              </div>

              {promoError && <p className="text-xs font-semibold" style={{ color: '#F87171' }}>{promoError}</p>}

              {appliedPromo && (
                <div className="p-3 rounded-xl flex items-center justify-between"
                  style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)' }}>
                  <div>
                    <p className="font-bold text-sm" style={{ color: 'var(--primary)' }}>Mã: {appliedPromo.code}</p>
                    <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>{appliedPromo.label}</p>
                  </div>
                  <button onClick={() => setAppliedPromo(null)} className="text-xs" style={{ color: '#F87171' }}>Gỡ bỏ</button>
                </div>
              )}
            </div>

            {/* Section 3: Giảm giá nhanh theo % */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>⚡ Giảm nhanh đơn hàng (%)</label>
              <div className="grid grid-cols-4 gap-2">
                {[0, 5, 10, 15].map(p => (
                  <button key={p} onClick={() => setManualDiscount(p)}
                    className="py-2 rounded-xl text-xs font-bold"
                    style={{
                      background: manualDiscount === p ? 'rgba(245,158,11,0.2)' : 'var(--muted)',
                      border: `1px solid ${manualDiscount === p ? 'var(--primary)' : 'var(--border)'}`,
                      color: manualDiscount === p ? 'var(--primary)' : '#94A3B8'
                    }}>
                    {p === 0 ? 'Tắt' : `${p}%`}
                  </button>
                ))}
              </div>
            </div>

            {/* Section 4: Đề xuất ưu đãi tốt nhất */}
            <div className="p-4 rounded-xl space-y-2" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>⭐ Đề xuất ưu đãi tối ưu nhất</p>
              
              <div className="space-y-1 text-xs">
                {member && (
                  <div className="flex justify-between">
                    <span style={{ color: '#94A3B8' }}>Hội viên ({member.rank}):</span>
                    <span className="font-mono-data font-bold">{fmt(memberDiscountAmt)}</span>
                  </div>
                )}
                {appliedPromo && (
                  <div className="flex justify-between">
                    <span style={{ color: '#94A3B8' }}>Voucher ({appliedPromo.code}):</span>
                    <span className="font-mono-data font-bold">{fmt(promoDiscountAmt)}</span>
                  </div>
                )}
                {manualDiscount > 0 && (
                  <div className="flex justify-between">
                    <span style={{ color: '#94A3B8' }}>Giảm tay ({manualDiscount}%):</span>
                    <span className="font-mono-data font-bold">{fmt(manualDiscountAmt)}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-2 text-sm font-black" style={{ borderTop: '1px solid var(--border)' }}>
                <span style={{ color: '#10B981' }}>Mức giảm áp dụng:</span>
                <span className="font-mono-data text-base" style={{ color: '#10B981' }}>−{fmt(discountAmt)}</span>
              </div>
            </div>

            <button onClick={() => setShowDiscount(false)}
              className="w-full h-12 rounded-xl font-black text-base shrink-0"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none', boxShadow: '0 4px 16px rgba(245,158,11,0.3)' }}>
              Xác nhận ưu đãi
            </button>
          </div>
        </div>
      )}

      {/* Payment Dialog */}
      {showPayment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div className="w-96 rounded-2xl p-6 flex flex-col gap-5"
            style={{ background: 'var(--card)', border: '1px solid var(--border)', boxShadow: '0 32px 64px rgba(0,0,0,0.5)' }}>
            <div className="flex items-center justify-between">
              <h3 className="font-black text-lg">Thanh toán</h3>
              <button onClick={() => setShowPayment(false)} style={{ color: '#94A3B8' }}>✕</button>
            </div>
            <div className="rounded-xl p-4 text-center" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
              <p className="text-sm" style={{ color: '#94A3B8' }}>Tổng thanh toán</p>
              <p className="text-3xl font-black font-mono-data mt-1" style={{ color: 'var(--primary)' }}>{fmt(total)}</p>
            </div>
            <div className="flex gap-2">
              {[{ k: 'cash' as const, label: '💵 Tiền mặt' }, { k: 'transfer' as const, label: '📱 Chuyển khoản' }].map(m => (
                <button key={m.k} onClick={() => setPayMethod(m.k)}
                  className="flex-1 py-3 rounded-xl text-sm font-bold"
                  style={{
                    background: payMethod === m.k ? 'rgba(245,158,11,0.15)' : 'var(--muted)',
                    border: `1px solid ${payMethod === m.k ? 'var(--primary)' : 'var(--border)'}`,
                    color: payMethod === m.k ? 'var(--primary)' : '#94A3B8'
                  }}>
                  {m.label}
                </button>
              ))}
            </div>
            {payMethod === 'cash' && (
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Khách đưa</label>
                <input type="number" placeholder="0"
                  value={cashInput}
                  onChange={e => setCashInput(e.target.value)}
                  className="w-full mt-1 px-4 py-3 rounded-xl text-right font-mono-data font-bold text-lg outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                {cashInput && Number(cashInput) >= total && (
                  <p className="text-sm mt-2 font-bold" style={{ color: '#10B981' }}>
                    Thối lại: {fmt(Number(cashInput) - total)}
                  </p>
                )}
              </div>
            )}
            {payMethod === 'transfer' && (
              <div className="rounded-xl p-4 text-center" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
                <p className="text-xs" style={{ color: '#94A3B8' }}>STK: <span className="font-mono-data font-bold" style={{ color: '#06B6D4' }}>9876543210</span></p>
                <p className="text-xs mt-1" style={{ color: '#94A3B8' }}>Ngân hàng: <span className="font-bold">MB Bank</span></p>
              </div>
            )}
            <button onClick={confirmPayment}
              className="w-full h-12 rounded-xl font-black text-base"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', color: '#0B0E14', border: 'none', boxShadow: '0 4px 16px rgba(245,158,11,0.3)' }}>
              ✓ Xác nhận thanh toán
            </button>
          </div>
        </div>
      )}
    </div>
  );
}