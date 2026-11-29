import { useState, useEffect } from 'react';
import NumericInput from '../components/NumericInput'
import { customer, employee, invoice, promotion } from '../lib/api';
import type { PosVoucher } from '../lib/api/promotion';
import { usePosCatalog } from '../hooks/usePosCatalog';
import { useToast } from '../components/ToastProvider';

interface ProductSize {
  id: number;
  name: string;
  extraPrice: number;
  ingredientPercentage: number;
}

interface CartItem {
  id: number;
  name: string;
  price: number;
  qty: number;
  categoryId: number | null;
  size: string;
  sizeId?: number;
  sizeExtraPrice: number;
  sizes: ProductSize[];
  ice: string;
  sugar: string;
  toppings: number[];
  img: string;
}

interface Drink {
  id: number;
  name: string;
  price: number;
  category: string;
  categoryId: number | null;
  img: string;
  sizes: ProductSize[];
}

interface Member {
  id: number;
  phone: string;
  name: string;
  discountPercent: number;
  tierName: string;
}

const iceOptions = ['Bình thường', 'Ít đá', 'Nhiều đá', 'Không đá'];
const sugarOptions = ['100%', '70%', '50%', '30%', 'Không đường'];
const menuItems = [
  { label: 'Bán hàng', view: 'pos', icon: '▦' },
  { label: 'Hóa đơn', view: 'invoice', icon: '▤' },
  { label: 'Kho quầy', view: 'inventory', icon: '▣' },
  { label: 'Mẻ bán thành phẩm', view: 'cooking', icon: '♨' },
  { label: 'Công thức pha chế', view: 'recipes', icon: '📋' },
  { label: 'Hao hụt / đổ vỡ', view: 'cancellation', icon: '⚠' },
];

interface Props {
  onNavigate: (view: string) => void;
  onLock: () => void;
  onEndShift?: () => void;
}

function fmt(n: number) {
  return n.toLocaleString('vi-VN') + 'đ';
}

function formatVoucherDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('vi-VN');
}

export default function POSView({ onNavigate, onLock, onEndShift }: Props) {
  const showToast = useToast();
  const { drinks, toppingOptions, allowedToppings, error: catalogError } = usePosCatalog();
  const posSession = employee.getSession();
  const [paymentError, setPaymentError] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [category, setCategory] = useState('Tất cả');
  const [page, setPage] = useState(0);
  const [time, setTime] = useState<Date | null>(null);
  const [selectedItem, setSelectedItem] = useState<CartItem | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [tempIce, setTempIce] = useState('Bình thường');
  const [tempSugar, setTempSugar] = useState('100%');
  const [tempToppings, setTempToppings] = useState<number[]>([]);
  const [tempSizeId, setTempSizeId] = useState<number | undefined>();
  const [showPayment, setShowPayment] = useState(false);
  const [cashInput, setCashInput] = useState('');

  // Discount & Member State
  const [showDiscount, setShowDiscount] = useState(false);
  const [phoneSearch, setPhoneSearch] = useState('');
  const [member, setMember] = useState<Member | null>(null);
  const [phoneError, setPhoneError] = useState('');
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [availablePromos, setAvailablePromos] = useState<PosVoucher[]>([]);
  const [promosLoading, setPromosLoading] = useState(false);
  const [promoValidating, setPromoValidating] = useState(false);
  const [appliedPromo, setAppliedPromo] = useState<PosVoucher | null>(null);
  const [promoError, setPromoError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const categories = ['Tất cả', ...new Set(drinks.map(drink => drink.category).filter(Boolean))];
  const cartProductKey = Array.from(new Set(cart.map(item => item.id)))
    .sort((left, right) => left - right)
    .join(',');

  useEffect(() => {
    setTime(new Date());
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    if (!member) {
      setAvailablePromos([]);
      setPromosLoading(false);
      return;
    }

    const productIds = cartProductKey ? cartProductKey.split(',').map(Number) : [];
    setAppliedPromo(null);
    setPromoCodeInput('');
    setPromoError('');
    setPromosLoading(true);
    promotion.findEligibleVouchers(member.id, productIds)
      .then(vouchers => {
        if (active) setAvailablePromos(vouchers);
      })
      .catch(error => {
        if (active) {
          setAvailablePromos([]);
          setPromoError(error instanceof Error ? error.message : 'Không tải được voucher phù hợp.');
        }
      })
      .finally(() => {
        if (active) setPromosLoading(false);
      });

    return () => {
      active = false;
    };
  }, [member?.id, cartProductKey]);

  const filtered = drinks.filter(d =>
    (category === 'Tất cả' || d.category === category)
    && d.name.toLocaleLowerCase('vi').includes(searchQuery.trim().toLocaleLowerCase('vi')),
  );
  const pageSize = 8;
  const totalPages = Math.ceil(filtered.length / pageSize);
  const pageDrinks = filtered.slice(page * pageSize, (page + 1) * pageSize);

  const addToCart = (drink: Drink) => {
    setCart(prev => {
      const defaultSize = drink.sizes[0];
      const ex = prev.find(c => c.id === drink.id
        && c.sizeId === defaultSize?.id
        && c.ice === 'Bình thường'
        && c.sugar === '100%'
        && c.toppings.length === 0);
      if (ex) return prev.map(c => c === ex ? { ...c, qty: c.qty + 1 } : c);
      return [...prev, {
        ...drink,
        qty: 1,
        size: defaultSize?.name ?? 'M',
        sizeId: defaultSize?.id,
        sizeExtraPrice: defaultSize?.extraPrice ?? 0,
        ice: 'Bình thường',
        sugar: '100%',
        toppings: [],
      }];
    });
  };

  const removeFromCart = (idx: number) => setCart(prev => prev.filter((_, i) => i !== idx));

  const getItemPrice = (item: CartItem) => {
    const toppingCost = (item.toppings || []).reduce((sum, toppingId) => {
      const top = toppingOptions.find(t => t.id === toppingId);
      return sum + (top ? top.price : 0);
    }, 0);
    return item.price + item.sizeExtraPrice + toppingCost;
  };

  const subtotal = cart.reduce((s, c) => s + getItemPrice(c) * c.qty, 0);

  // Tính tiền giảm tốt nhất
  const memberDiscountAmt = member ? Math.round((subtotal * member.discountPercent) / 100) : 0;
  const promoEligibleTotal = appliedPromo
    ? cart.reduce((sum, item) => {
      const matchesProduct = appliedPromo.productId === null || appliedPromo.productId === item.id;
      const matchesCategory = appliedPromo.categoryId === null || appliedPromo.categoryId === item.categoryId;
      return matchesProduct && matchesCategory ? sum + getItemPrice(item) * item.qty : sum;
    }, 0)
    : 0;
  const promoDiscountAmt = appliedPromo
    ? Math.round((promoEligibleTotal * appliedPromo.value) / 100)
    : 0;

  // Chọn ra mức giảm cao nhất
  const discountAmt = Math.min(subtotal, Math.max(memberDiscountAmt, promoDiscountAmt));
  const total = Math.max(0, subtotal - discountAmt);

  const openOptions = (item: CartItem) => {
    setSelectedItem(item);
    setTempIce(item.ice);
    setTempSugar(item.sugar);
    setTempToppings(item.toppings || []);
    setTempSizeId(item.sizeId);
    setShowOptions(true);
  };

  const toggleTopping = (toppingId: number) => {
    setTempToppings(prev =>
      prev.includes(toppingId) ? prev.filter(t => t !== toppingId) : [...prev, toppingId]
    );
  };

  const saveOptions = () => {
    if (!selectedItem) return;
    const selectedSize = selectedItem.sizes.find(size => size.id === tempSizeId);
    setCart(prev => prev.map((c, idx) =>
      cart.indexOf(selectedItem) === idx
        ? {
          ...c,
          ice: tempIce,
          sugar: tempSugar,
          toppings: tempToppings,
          size: selectedSize?.name ?? 'M',
          sizeId: selectedSize?.id,
          sizeExtraPrice: selectedSize?.extraPrice ?? 0,
        }
        : c
    ));
    setShowOptions(false);
  };

  const percentageForIce = (label: string) => ({
    'Bình thường': 100,
    'Ít đá': 70,
    'Nhiều đá': 120,
    'Không đá': 0,
  }[label] ?? 100);

  const percentageForSugar = (label: string) => ({
    '100%': 100,
    '70%': 70,
    '50%': 50,
    '30%': 30,
    'Không đường': 0,
  }[label] ?? 100);

  const confirmPayment = async () => {
    if (!posSession?.shift) {
      const message = 'Không tìm thấy ca đang mở. Vui lòng đăng nhập và mở ca lại.';
      setPaymentError(message);
      showToast(message, 'error');
      return;
    }
    const cashReceived = Number(cashInput) || 0;
    if (cashReceived < total) {
      const message = 'Tiền khách đưa chưa đủ thanh toán.';
      setPaymentError(message);
      showToast(message, 'error');
      return;
    }
    try {
      const createdInvoice = await invoice.create({
        payment: 'cash',
        cashReceived,
        customerId: member?.id,
        voucherCode: appliedPromo?.code,
        items: cart.map(item => ({
          productId: item.id,
          sizeId: item.sizeId,
          quantity: item.qty,
          toppings: item.toppings.map(toppingId => ({ toppingId, quantity: 1 })),
          icePercentage: percentageForIce(item.ice),
          sugarPercentage: percentageForSugar(item.sugar),
        })),
      });
      showToast(`Thanh toán thành công · ${createdInvoice.invoiceCode}`);
      setCart([]);
      setMember(null);
      setAppliedPromo(null);
      setShowPayment(false);
      setCashInput('');
      setPaymentError('');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Không thể tạo hóa đơn.';
      setPaymentError(message);
      showToast(message, 'error');
    }
  };

  // Tra cứu thành viên
  const handleSearchMember = async () => {
    setMember(null);
    setAppliedPromo(null);
    setAvailablePromos([]);
    setPromoCodeInput('');
    setPhoneError('');
    setPromoError('');
    try {
      const found = await customer.findByPhone(phoneSearch.trim());
      if (!found) {
        setPhoneError('Không tìm thấy thông tin hội viên!');
        return;
      }
      setMember({
        id: found.customerId,
        phone: found.phoneNumber,
        name: found.fullName ?? 'Khách hàng',
        tierName: found.tierName ?? 'Thành viên',
        discountPercent: Number(found.discountPercentage ?? 0),
      });
      setPhoneError('');
    } catch (error) {
      setPhoneError(error instanceof Error ? error.message : 'Không thể tra cứu hội viên.')
    }
  };

  // Áp dụng mã giảm giá
  const handleApplyPromo = async (voucherCode = promoCodeInput) => {
    if (!member) {
      setPromoError('Tra cứu và chọn khách hàng trước khi áp dụng voucher.');
      return;
    }
    const code = voucherCode.trim().toUpperCase();
    if (!code) {
      setPromoError('Nhập mã voucher cần kiểm tra.');
      return;
    }

    try {
      setPromoValidating(true);
      const productIds = cartProductKey ? cartProductKey.split(',').map(Number) : [];
      const result = await promotion.validateVoucher(member.id, code, productIds);
      setAppliedPromo(result);
      setPromoCodeInput(result.code);
      setPromoError('');
    } catch (error) {
      setAppliedPromo(null);
      setPromoError(error instanceof Error ? error.message : 'Không thể xác thực mã khuyến mãi.');
    } finally {
      setPromoValidating(false);
    }
  };

  return (
    <div className="flex flex-col h-screen" style={{ background: 'var(--background)' }}>
      {catalogError && <p role="alert" className="px-5 py-2 text-sm" style={{ color: '#F87171' }}>{catalogError}</p>}

      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 lg:px-6 h-16 shrink-0"
        style={{ background: 'var(--card)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
            style={{ background: 'linear-gradient(135deg,#F59E0B,#D97706)', boxShadow: '0 6px 20px rgba(245,158,11,0.2)' }}>🧋</div>
          <div className="min-w-0">
            <p className="font-black text-sm lg:text-base tracking-tight truncate">Trà Sữa Đài Loan</p>
            <p className="text-[11px] truncate" style={{ color: '#64748B' }}>Hệ thống bán hàng tại quầy</p>
          </div>
        </div>

        <div className="flex items-center gap-2 lg:gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-bold">{posSession?.employee.branchName ?? 'Chưa xác định chi nhánh'}</span>
          </div>
          <div className="hidden md:block text-right">
            <p className="text-xs font-bold">{posSession?.employee.employeeName ?? 'Nhân viên POS'}</p>
            <p className="font-mono-data text-[11px]" style={{ color: '#94A3B8' }}>{time?.toLocaleTimeString('vi-VN') ?? '--:--:--'}</p>
          </div>
          <span className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold"
            style={{ background: 'rgba(16,185,129,0.12)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)' }}>
            ● Ca đang mở
          </span>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">

        <aside className="order-1 w-16 lg:w-60 shrink-0 flex flex-col px-2 lg:px-3 py-4"
          style={{ background: '#10131B', borderRight: '1px solid var(--border)' }}>
          <p className="hidden lg:block px-3 mb-2 text-[10px] font-black uppercase tracking-[0.18em]"
            style={{ color: '#64748B' }}>Nghiệp vụ</p>
          <nav className="flex flex-col gap-1.5">
            {menuItems.map(item => {
              const active = item.view === 'pos';
              return (
                <button key={item.view} onClick={() => onNavigate(item.view)}
                  title={item.label}
                  className="w-full min-h-11 rounded-xl flex items-center justify-center lg:justify-start gap-3 px-2 lg:px-3 text-left"
                  style={{
                    background: active ? 'rgba(245,158,11,0.13)' : 'transparent',
                    color: active ? 'var(--primary)' : '#94A3B8',
                    border: `1px solid ${active ? 'rgba(245,158,11,0.25)' : 'transparent'}`,
                  }}>
                  <span className="w-6 text-center text-base">{item.icon}</span>
                  <span className="hidden lg:inline text-xs font-bold">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="hidden lg:block mt-auto rounded-2xl p-3"
            style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
            <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#64748B' }}>Phiên làm việc</p>
            <p className="mt-1 text-xs font-bold">Ca #{posSession?.shift?.shiftCode ?? 'chưa mở'}</p>
          </div>

          <div className="mt-auto lg:mt-3 flex flex-col gap-2">
            <button onClick={onEndShift}
              className="w-full min-h-11 rounded-xl flex items-center justify-center lg:justify-start gap-3 px-2 lg:px-3 text-xs font-black"
              title="Kết ca"
              style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)', color: '#10B981' }}>
              <span className="w-6 text-center">⇥</span>
              <span className="hidden lg:inline">Đóng ca</span>
            </button>
            <button onClick={onLock}
              className="w-full min-h-11 rounded-xl flex items-center justify-center lg:justify-start gap-3 px-2 lg:px-3 text-xs font-bold"
              title="Khóa / đăng xuất"
              style={{ background: 'transparent', border: '1px solid var(--border)', color: '#94A3B8' }}>
              <span className="w-6 text-center">⌑</span>
              <span className="hidden lg:inline">Khóa màn hình</span>
            </button>
          </div>
        </aside>

        {/* Left: Cart */}
        <aside className="order-3 w-[280px] xl:w-[330px] flex flex-col shrink-0"
          style={{ background: 'var(--card)', borderLeft: '1px solid var(--border)' }}>
          <div className="px-4 py-3 flex items-center justify-between shrink-0"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <span className="font-bold text-sm">🧾 Đơn hàng hiện tại</span>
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
                    <p className="text-xs mt-0.5" style={{ color: '#94A3B8' }}>
                      {item.size} · Đá: {item.ice} · Đường: {item.sugar}
                    </p>
                    {item.toppings && item.toppings.length > 0 && (
                      <p className="text-xs mt-0.5 font-medium" style={{ color: '#F59E0B' }}>
                        + {item.toppings.map(id => toppingOptions.find(t => t.id === id)?.name ?? `#${id}`).join(', ')}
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

        {/* Product catalog */}
        <main className="order-2 flex-1 min-w-0 flex flex-col overflow-hidden p-4 lg:p-5 gap-3">
          <div className="flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <h1 className="text-lg lg:text-xl font-black tracking-tight">Tạo đơn hàng</h1>
              <p className="hidden sm:block text-xs mt-1" style={{ color: '#64748B' }}>Chọn sản phẩm, tùy chỉnh món và thêm vào hóa đơn</p>
            </div>
            <label className="w-44 sm:w-64 lg:w-72 flex items-center gap-2 px-3 h-10 rounded-xl shrink-0"
              style={{ background: 'var(--card)', border: '1px solid var(--border)' }}>
              <span aria-hidden="true" style={{ color: '#64748B' }}>⌕</span>
              <input value={searchQuery} onChange={event => { setSearchQuery(event.target.value); setPage(0); }}
                placeholder="Tìm món..."
                className="w-full bg-transparent outline-none text-xs"
                style={{ color: 'var(--foreground)' }} />
            </label>
          </div>

          {/* Categories */}
          <div className="flex gap-2 shrink-0 overflow-x-auto pb-1">
            {categories.map(cat => (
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
          <div className="flex-1 grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-4 gap-3 overflow-y-auto content-start">
            {pageDrinks.length === 0 ? (
              <div className="col-span-full rounded-2xl p-8 text-center"
                style={{ background: 'var(--card)', border: '1px dashed var(--border)' }}>
                <p className="text-2xl mb-2">⌕</p>
                <p className="text-sm font-bold">{searchQuery ? 'Không tìm thấy món phù hợp' : 'Chưa có sản phẩm để bán'}</p>
                <p className="text-xs mt-1" style={{ color: '#64748B' }}>
                  {searchQuery ? 'Thử từ khóa hoặc danh mục khác.' : 'Kiểm tra kết nối danh mục sản phẩm.'}
                </p>
              </div>
            ) : pageDrinks.map(drink => (
              <button key={drink.id} onClick={() => addToCart(drink)}
                className="rounded-2xl overflow-hidden flex flex-col active:scale-95 transition-transform"
                style={{ background: 'var(--card)', border: '1px solid var(--border)', cursor: 'pointer', textAlign: 'left' }}>
                <div className="h-28 relative overflow-hidden" style={{ background: '#1a1d26' }}>
                  {drink.img ? (
                    <img src={drink.img} alt={drink.name}
                      className="w-full h-full object-cover"
                      style={{ opacity: 0.9 }} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl" aria-hidden="true">🧋</div>
                  )}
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
            <p className="hidden md:block flex-1 text-xs" style={{ color: '#64748B' }}>
              {filtered.length} món · {cart.reduce((sum, item) => sum + item.qty, 0)} món trong đơn
            </p>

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

            {selectedItem.sizes.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: '#94A3B8' }}>📏 Kích cỡ</p>
                <div className="grid grid-cols-3 gap-2">
                  {selectedItem.sizes.map(size => (
                    <button key={size.id} onClick={() => setTempSizeId(size.id)}
                      className="py-2.5 rounded-xl text-sm font-bold"
                      style={{
                        background: tempSizeId === size.id ? 'rgba(245,158,11,0.15)' : 'var(--muted)',
                        border: `1px solid ${tempSizeId === size.id ? 'var(--primary)' : 'var(--border)'}`,
                        color: tempSizeId === size.id ? 'var(--primary)' : '#94A3B8',
                      }}>
                      {size.name}{size.extraPrice > 0 ? ` +${fmt(size.extraPrice)}` : ''}
                    </button>
                  ))}
                </div>
              </div>
            )}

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
                {toppingOptions
                  .filter(top => (allowedToppings[selectedItem.id] ?? []).includes(top.id))
                  .map(top => {
                  const isSelected = tempToppings.includes(top.id);
                  return (
                    <button key={top.id} onClick={() => toggleTopping(top.id)}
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
                {(allowedToppings[selectedItem.id] ?? []).length === 0 && (
                  <p className="col-span-2 text-xs" style={{ color: '#64748B' }}>Sản phẩm này chưa có topping được phép.</p>
                )}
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
                      Hạng: <span className="font-bold text-amber-400">{member.tierName}</span>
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

            {/* Section 2: Voucher đủ điều kiện cho khách và giỏ hàng */}
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>
                🎟️ Voucher hợp lệ cho khách và đơn hàng
              </label>
              {!member && (
                <p className="text-xs" style={{ color: '#94A3B8' }}>
                  Tra cứu khách hàng để xem voucher áp dụng được.
                </p>
              )}
              {member && promosLoading && (
                <p className="text-xs" style={{ color: '#94A3B8' }}>Đang kiểm tra voucher với máy chủ...</p>
              )}
              {member && !promosLoading && availablePromos.length > 0 && (
                <div className="space-y-2">
                  {availablePromos.map(voucher => {
                    const selected = appliedPromo?.code === voucher.code;
                    return (
                      <button
                        key={voucher.promotionId}
                        type="button"
                        aria-pressed={selected}
                        disabled={promoValidating}
                        onClick={() => void handleApplyPromo(voucher.code)}
                        className="w-full p-3 rounded-xl flex items-center justify-between gap-3 text-left"
                        style={{
                          background: selected ? 'rgba(16,185,129,0.12)' : 'var(--muted)',
                          border: `1px solid ${selected ? '#10B981' : 'var(--border)'}`,
                          color: 'var(--foreground)',
                          opacity: promoValidating ? 0.65 : 1,
                        }}
                      >
                        <span className="min-w-0">
                          <span className="block font-bold text-sm truncate">{voucher.label}</span>
                          <span className="block text-xs mt-1" style={{ color: '#94A3B8' }}>
                            {voucher.code} · Giảm {voucher.value}% · HSD {formatVoucherDate(voucher.endDate)}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-bold" style={{ color: selected ? '#10B981' : 'var(--primary)' }}>
                          {selected ? 'Đang chọn' : 'Chọn'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
              {member && !promosLoading && availablePromos.length === 0 && !promoError && (
                <p className="text-xs" style={{ color: '#94A3B8' }}>
                  {cartProductKey
                    ? 'Không có voucher còn hạn phù hợp với chi nhánh và sản phẩm trong giỏ.'
                    : 'Thêm sản phẩm vào đơn để kiểm tra voucher áp dụng được.'}
                </p>
              )}

              <label className="block text-xs font-bold uppercase tracking-widest pt-2" style={{ color: '#94A3B8' }}>
                Hoặc nhập mã thủ công
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nhập mã voucher"
                  value={promoCodeInput}
                  onChange={e => { setPromoCodeInput(e.target.value); setPromoError(''); }}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none font-mono-data uppercase"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }}
                />
                <button onClick={() => void handleApplyPromo()}
                  disabled={promoValidating}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold"
                  style={{ background: 'rgba(245,158,11,0.15)', border: '1px solid var(--primary)', color: 'var(--primary)', opacity: promoValidating ? 0.65 : 1 }}>
                  {promoValidating ? 'Đang kiểm tra' : 'Kiểm tra & áp dụng'}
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

            {/* Đề xuất ưu đãi tốt nhất */}
            <div className="p-4 rounded-xl space-y-2" style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}>
              <p className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>⭐ Đề xuất ưu đãi tối ưu nhất</p>
              
              <div className="space-y-1 text-xs">
                {member && (
                  <div className="flex justify-between">
                    <span style={{ color: '#94A3B8' }}>Hội viên ({member.tierName}):</span>
                    <span className="font-mono-data font-bold">{fmt(memberDiscountAmt)}</span>
                  </div>
                )}
                {appliedPromo && (
                  <div className="flex justify-between">
                    <span style={{ color: '#94A3B8' }}>Voucher ({appliedPromo.code}):</span>
                    <span className="font-mono-data font-bold">{fmt(promoDiscountAmt)}</span>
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
              <div>
                <label className="text-xs font-bold uppercase tracking-widest" style={{ color: '#94A3B8' }}>Khách đưa</label>
                <NumericInput placeholder="0"
                  value={cashInput}
                  onChange={e => setCashInput(e.target.value)}
                  className="w-full mt-1 px-4 py-3 rounded-xl text-left font-mono-data font-bold text-lg outline-none"
                  style={{ background: 'var(--muted)', border: '1px solid var(--border)', color: 'var(--foreground)' }} />
                {cashInput && Number(cashInput) >= total && (
                  <p className="text-sm mt-2 font-bold" style={{ color: '#10B981' }}>
                    Thối lại: {fmt(Number(cashInput) - total)}
                  </p>
                )}
              </div>
            {paymentError && <p role="alert" className="text-sm font-semibold" style={{ color: '#F87171' }}>{paymentError}</p>}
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