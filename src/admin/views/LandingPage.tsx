import { useState } from 'react'

interface Props {
  onGetStarted: () => void
}

const FEATURES = [
  {
    icon: '🏪',
    title: 'Quản lý đa cửa hàng',
    desc: 'Quản lý không giới hạn chi nhánh từ một tài khoản duy nhất. Chuyển đổi cửa hàng tức thì.',
    color: '#0ea5a0',
  },
  {
    icon: '⏰',
    title: 'Xếp ca thông minh',
    desc: 'Phân ca nhân viên theo từng cửa hàng. Theo dõi ca đang mở, tự động cảnh báo ca quên đóng.',
    color: '#6366f1',
  },
  {
    icon: '💰',
    title: 'Giá linh hoạt theo quán',
    desc: 'Thiết lập bảng giá riêng biệt cho từng chi nhánh. Giá chuẩn hoặc giá theo khu vực.',
    color: '#f59e0b',
  },
  {
    icon: '📦',
    title: 'Kho thời gian thực',
    desc: 'Theo dõi tồn kho từng quán riêng biệt. Cảnh báo sắp hết, nhập hàng và giao nhận kho tổng.',
    color: '#10b981',
  },
  {
    icon: '🧾',
    title: 'POS tích hợp sẵn',
    desc: 'Tạo hóa đơn nhanh ngay trên thiết bị. Hỗ trợ tiền mặt, chuyển khoản và các size ly.',
    color: '#ec4899',
  },
  {
    icon: '📊',
    title: 'Báo cáo chi tiết',
    desc: 'Doanh thu, hao hụt, chấm lương và sản phẩm bán chạy — tất cả trên một màn hình.',
    color: '#ef4444',
  },
]

const PLANS = [
  {
    name: 'Starter',
    badge: '',
    price: '299.000',
    period: '/tháng',
    desc: 'Lý tưởng cho quán đơn lẻ mới bắt đầu',
    color: '#6366f1',
    features: [
      '1 cửa hàng',
      'Tối đa 10 nhân viên',
      'POS & Quản lý ca',
      'Kho & Kiểm kê',
      'Báo cáo cơ bản',
      'Hỗ trợ email',
    ],
    cta: 'Dùng thử 14 ngày',
    highlight: false,
  },
  {
    name: 'Growth',
    badge: 'Phổ biến nhất',
    price: '799.000',
    period: '/tháng',
    desc: 'Dành cho chuỗi nhỏ đang mở rộng',
    color: '#0ea5a0',
    features: [
      'Tối đa 5 cửa hàng',
      'Không giới hạn nhân viên',
      'Giá linh hoạt theo quán',
      'Kho tổng + kho từng quán',
      'Báo cáo nâng cao & hao hụt',
      'Chấm lương tự động',
      'Hỗ trợ chat ưu tiên',
    ],
    cta: 'Bắt đầu ngay',
    highlight: true,
  },
  {
    name: 'Enterprise',
    badge: '',
    price: '1.999.000',
    period: '/tháng',
    desc: 'Cho chuỗi lớn với nhu cầu tùy chỉnh cao',
    color: '#0f1117',
    features: [
      'Không giới hạn cửa hàng',
      'Không giới hạn nhân viên',
      'API tích hợp',
      'Branding tùy chỉnh',
      'SLA uptime 99.9%',
      'Onboarding tận nơi',
      'Hỗ trợ 24/7 — hotline',
    ],
    cta: 'Liên hệ tư vấn',
    highlight: false,
  },
]

const STATS = [
  { value: '200+', label: 'Chuỗi quán tin dùng' },
  { value: '1.200+', label: 'Chi nhánh đang hoạt động' },
  { value: '50K+', label: 'Hóa đơn xử lý mỗi ngày' },
  { value: '99.8%', label: 'Uptime đảm bảo' },
]

const TESTIMONIALS = [
  {
    name: 'Nguyễn Thành Tâm',
    role: 'Chủ chuỗi Chatime Việt Nam — 8 chi nhánh',
    avatar: 'T',
    color: '#0ea5a0',
    quote: 'Từ khi dùng hệ thống, tôi kiểm soát được tất cả 8 quán chỉ với điện thoại. Xếp ca, kho, doanh thu — mọi thứ trong tầm tay.',
  },
  {
    name: 'Lê Phương Linh',
    role: 'Quản lý Nước Ngon — 3 cơ sở TP.HCM',
    avatar: 'L',
    color: '#6366f1',
    quote: 'Tính năng giá linh hoạt theo quán giúp tôi áp giá khu vực riêng mà không cần chỉnh thủ công từng máy POS nữa.',
  },
]

export default function LandingPage({ onGetStarted }: Props) {
  const [pricingAnnual, setPricingAnnual] = useState(false)

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif", color: '#0f1117', overflowX: 'hidden' }}>

      {/* ── Navbar ── */}
      <nav style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(15,17,23,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '0 clamp(20px,5vw,80px)' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 34, height: 34, background: '#0ea5a0', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 17, fontWeight: 800 }}>N</div>
            <span style={{ fontSize: 17, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>Nước Ngon POS</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <a href="#features" style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.65)', textDecoration: 'none', padding: '6px 12px', display: 'none' }}>Tính năng</a>
            <a href="#pricing" style={{ fontSize: 13.5, color: 'rgba(255,255,255,0.65)', textDecoration: 'none', padding: '6px 12px' }}>Bảng giá</a>
            <button
              onClick={onGetStarted}
              style={{ background: '#0ea5a0', color: '#fff', border: 'none', borderRadius: 8, padding: '9px 20px', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', transition: 'background 0.15s' }}
              onMouseEnter={e => (e.currentTarget.style.background = '#0d9490')}
              onMouseLeave={e => (e.currentTarget.style.background = '#0ea5a0')}
            >
              Vào hệ thống →
            </button>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{ background: 'linear-gradient(135deg, #0f1117 0%, #0d2235 50%, #0e3a3a 100%)', padding: 'clamp(64px,10vw,100px) clamp(20px,5vw,80px) clamp(48px,8vw,80px)', position: 'relative', overflow: 'hidden' }}>
        {/* background grid */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(14,165,160,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(14,165,160,0.06) 1px, transparent 1px)', backgroundSize: '50px 50px', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(14,165,160,0.15)', border: '1px solid rgba(14,165,160,0.3)', borderRadius: 9999, padding: '5px 14px', marginBottom: 24 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0ea5a0', display: 'inline-block', animation: 'pulse 2s infinite' }} />
            <span style={{ fontSize: 12.5, color: '#5eead4', fontWeight: 600 }}>Mới · Hỗ trợ quản lý không giới hạn cửa hàng</span>
          </div>

          <h1 style={{ fontSize: 'clamp(36px,6vw,68px)', fontWeight: 800, color: '#fff', margin: '0 0 16px', lineHeight: 1.1, letterSpacing: '-0.03em', maxWidth: 700 }}>
            Quản lý chuỗi quán nước
            <br />
            <span style={{ color: '#0ea5a0' }}>từ một bảng điều khiển</span>
          </h1>
          <p style={{ fontSize: 'clamp(15px,2vw,19px)', color: 'rgba(255,255,255,0.65)', maxWidth: 560, marginBottom: 36, lineHeight: 1.6 }}>
            Hệ thống POS + quản lý kho + xếp ca + bảng giá riêng từng quán — tất cả trong một nền tảng duy nhất. Dành cho chuỗi đồ uống Việt Nam.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 60 }}>
            <button
              onClick={onGetStarted}
              style={{ background: '#0ea5a0', color: '#fff', border: 'none', borderRadius: 10, padding: '14px 28px', fontSize: 15, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 8 }}
              onMouseEnter={e => { e.currentTarget.style.background = '#0d9490'; e.currentTarget.style.transform = 'translateY(-1px)' }}
              onMouseLeave={e => { e.currentTarget.style.background = '#0ea5a0'; e.currentTarget.style.transform = 'translateY(0)' }}
            >
              Dùng thử miễn phí 14 ngày
              <span style={{ fontSize: 18 }}>→</span>
            </button>
            <button
              onClick={onGetStarted}
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.85)', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 10, padding: '14px 24px', fontSize: 15, fontWeight: 500, cursor: 'pointer', transition: 'all 0.15s' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.1)')}
              onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.06)')}
            >
              Xem demo trực tiếp ▶
            </button>
          </div>

          {/* Stats row */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 1, background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, overflow: 'hidden', maxWidth: 600 }}>
            {STATS.map((s, i) => (
              <div key={i} style={{ padding: '18px 20px', background: 'rgba(255,255,255,0.04)', textAlign: 'center' }}>
                <div style={{ fontSize: 'clamp(20px,3vw,28px)', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', fontFamily: "'JetBrains Mono', monospace" }}>{s.value}</div>
                <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.5)', marginTop: 3 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Hero dashboard preview */}
        <div style={{ maxWidth: 1100, margin: '48px auto 0', position: 'relative' }}>
          <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 16, padding: '20px', backdropFilter: 'blur(10px)' }}>
            {/* mock toolbar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, paddingBottom: 14, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ display: 'flex', gap: 5 }}>
                {['#ef4444','#f59e0b','#10b981'].map((c,i) => <div key={i} style={{ width: 10, height: 10, borderRadius: '50%', background: c }} />)}
              </div>
              <div style={{ flex: 1, height: 24, background: 'rgba(255,255,255,0.06)', borderRadius: 6, maxWidth: 300, display: 'flex', alignItems: 'center', padding: '0 10px' }}>
                <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)' }}>app.nuocngon.vn/dashboard</span>
              </div>
            </div>
            {/* mock dashboard content */}
            <div style={{ display: 'grid', gridTemplateColumns: '180px 1fr', gap: 14 }}>
              {/* mock sidebar */}
              <div style={{ borderRight: '1px solid rgba(255,255,255,0.06)', paddingRight: 14 }}>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ height: 8, background: 'rgba(14,165,160,0.3)', borderRadius: 4, marginBottom: 6, width: '70%' }} />
                  <div style={{ height: 8, background: 'rgba(255,255,255,0.08)', borderRadius: 4, marginBottom: 6, width: '85%' }} />
                  <div style={{ height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 4, width: '60%' }} />
                </div>
                <div style={{ height: 7, background: 'rgba(255,255,255,0.04)', borderRadius: 4, marginBottom: 5, width: '45%' }} />
                <div style={{ height: 8, background: 'rgba(255,255,255,0.07)', borderRadius: 4, marginBottom: 5, width: '90%' }} />
                <div style={{ height: 8, background: 'rgba(255,255,255,0.05)', borderRadius: 4, marginBottom: 5, width: '80%' }} />
                <div style={{ height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 4, width: '75%' }} />
              </div>
              {/* mock content */}
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 14 }}>
                  {[['5.31tr₫', '#0ea5a0'], ['119 đơn', '#6366f1'], ['3 ca', '#f59e0b'], ['2 cảnh báo', '#ef4444']].map(([v, c], i) => (
                    <div key={i} style={{ background: 'rgba(255,255,255,0.05)', borderRadius: 8, padding: '12px', borderTop: `2px solid ${c}` }}>
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#fff', fontFamily: "'JetBrains Mono', monospace" }}>{v}</div>
                      <div style={{ height: 6, background: 'rgba(255,255,255,0.1)', borderRadius: 3, marginTop: 6, width: '60%' }} />
                    </div>
                  ))}
                </div>
                <div style={{ background: 'rgba(255,255,255,0.04)', borderRadius: 8, padding: 14, height: 80, display: 'flex', alignItems: 'flex-end', gap: 5 }}>
                  {[45, 62, 38, 71, 55, 80, 58].map((h, i) => (
                    <div key={i} style={{ flex: 1, background: i === 5 ? '#0ea5a0' : 'rgba(14,165,160,0.3)', borderRadius: '3px 3px 0 0', height: `${h}%`, transition: 'height 0.3s' }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
          {/* glow */}
          <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '60%', height: '40%', background: 'rgba(14,165,160,0.12)', filter: 'blur(60px)', pointerEvents: 'none', borderRadius: '50%' }} />
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" style={{ padding: 'clamp(60px,8vw,96px) clamp(20px,5vw,80px)', background: '#fff' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 56 }}>
            <div style={{ display: 'inline-block', background: '#f0fdfa', color: '#0ea5a0', fontSize: 12.5, fontWeight: 700, padding: '4px 14px', borderRadius: 9999, marginBottom: 14, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Tính năng nổi bật</div>
            <h2 style={{ fontSize: 'clamp(28px,4vw,42px)', fontWeight: 800, margin: '0 0 14px', letterSpacing: '-0.02em' }}>Mọi thứ cần thiết để vận hành chuỗi quán</h2>
            <p style={{ fontSize: 16, color: '#6b7280', maxWidth: 520, margin: '0 auto' }}>Không cần kết hợp nhiều phần mềm khác nhau. Nước Ngon POS cung cấp đầy đủ mọi công cụ trong một nền tảng.</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 20 }}>
            {FEATURES.map((f, i) => (
              <div
                key={i}
                style={{ border: '1px solid #f3f4f6', borderRadius: 14, padding: '28px 26px', transition: 'all 0.2s', cursor: 'default' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = f.color; e.currentTarget.style.boxShadow = `0 8px 24px ${f.color}18`; e.currentTarget.style.transform = 'translateY(-2px)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#f3f4f6'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'translateY(0)' }}
              >
                <div style={{ width: 46, height: 46, borderRadius: 12, background: f.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, marginBottom: 16 }}>
                  {f.icon}
                </div>
                <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px', color: '#0f1117' }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: '#6b7280', margin: 0, lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section style={{ padding: 'clamp(60px,8vw,96px) clamp(20px,5vw,80px)', background: '#f8fafc' }}>
        <div style={{ maxWidth: 900, margin: '0 auto', textAlign: 'center' }}>
          <div style={{ display: 'inline-block', background: '#ede9fe', color: '#6366f1', fontSize: 12.5, fontWeight: 700, padding: '4px 14px', borderRadius: 9999, marginBottom: 14, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Bắt đầu dễ dàng</div>
          <h2 style={{ fontSize: 'clamp(26px,3.5vw,38px)', fontWeight: 800, marginBottom: 48, letterSpacing: '-0.02em' }}>Thiết lập trong vòng 10 phút</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
            {[
              { step: '01', title: 'Tạo tài khoản', desc: 'Đăng ký miễn phí, không cần thẻ tín dụng. Dùng thử đầy đủ 14 ngày.' },
              { step: '02', title: 'Thêm cửa hàng', desc: 'Nhập thông tin chi nhánh, cấu hình nhân viên và bảng giá riêng cho từng quán.' },
              { step: '03', title: 'Vận hành ngay', desc: 'POS, kho và xếp ca hoạt động ngay lập tức. Dữ liệu đồng bộ tức thì mọi thiết bị.' },
            ].map((item) => (
              <div key={item.step} style={{ textAlign: 'center' }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: '#0ea5a0', color: '#fff', fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', fontFamily: "'JetBrains Mono', monospace" }}>{item.step}</div>
                <h3 style={{ fontSize: 17, fontWeight: 700, margin: '0 0 8px' }}>{item.title}</h3>
                <p style={{ fontSize: 14, color: '#6b7280', margin: 0, lineHeight: 1.6 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section style={{ padding: 'clamp(60px,8vw,96px) clamp(20px,5vw,80px)', background: '#fff' }}>
        <div style={{ maxWidth: 900, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 40 }}>
            <h2 style={{ fontSize: 'clamp(24px,3vw,36px)', fontWeight: 800, margin: 0, letterSpacing: '-0.02em' }}>Chủ quán nói gì về chúng tôi</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
            {TESTIMONIALS.map((t, i) => (
              <div key={i} style={{ border: '1px solid #f3f4f6', borderRadius: 14, padding: '28px', background: '#fafafa' }}>
                <div style={{ fontSize: 32, color: t.color, marginBottom: 12, lineHeight: 1 }}>"</div>
                <p style={{ fontSize: 15, color: '#374151', lineHeight: 1.65, margin: '0 0 20px', fontStyle: 'italic' }}>{t.quote}</p>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 38, height: 38, borderRadius: '50%', background: t.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 16, flexShrink: 0 }}>{t.avatar}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f1117' }}>{t.name}</div>
                    <div style={{ fontSize: 12, color: '#9ca3af' }}>{t.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" style={{ padding: 'clamp(60px,8vw,96px) clamp(20px,5vw,80px)', background: '#f8fafc' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <div style={{ display: 'inline-block', background: '#fef3c7', color: '#92400e', fontSize: 12.5, fontWeight: 700, padding: '4px 14px', borderRadius: 9999, marginBottom: 14, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Bảng giá</div>
            <h2 style={{ fontSize: 'clamp(26px,3.5vw,40px)', fontWeight: 800, marginBottom: 16, letterSpacing: '-0.02em' }}>Chọn gói phù hợp với quy mô</h2>
            <p style={{ fontSize: 15, color: '#6b7280', marginBottom: 24 }}>Bắt đầu miễn phí, nâng cấp khi cần. Hủy bất kỳ lúc nào.</p>
            {/* Billing toggle */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: '#f3f4f6', borderRadius: 9999, padding: '4px' }}>
              <button
                onClick={() => setPricingAnnual(false)}
                style={{ padding: '7px 18px', borderRadius: 9999, fontSize: 13.5, fontWeight: 500, border: 'none', cursor: 'pointer', background: !pricingAnnual ? '#fff' : 'transparent', color: !pricingAnnual ? '#0f1117' : '#9ca3af', boxShadow: !pricingAnnual ? '0 1px 4px rgba(0,0,0,0.1)' : 'none', transition: 'all 0.15s' }}
              >Hàng tháng</button>
              <button
                onClick={() => setPricingAnnual(true)}
                style={{ padding: '7px 18px', borderRadius: 9999, fontSize: 13.5, fontWeight: 500, border: 'none', cursor: 'pointer', background: pricingAnnual ? '#fff' : 'transparent', color: pricingAnnual ? '#0f1117' : '#9ca3af', boxShadow: pricingAnnual ? '0 1px 4px rgba(0,0,0,0.1)' : 'none', transition: 'all 0.15s', display: 'flex', alignItems: 'center', gap: 7 }}
              >
                Hàng năm
                <span style={{ background: '#dcfce7', color: '#15803d', fontSize: 11, fontWeight: 700, padding: '1px 7px', borderRadius: 9999 }}>-20%</span>
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 20, alignItems: 'start' }}>
            {PLANS.map((plan) => {
              const rawPrice = parseInt(plan.price.replace(/\./g, ''))
              const displayPrice = pricingAnnual
                ? Math.round(rawPrice * 0.8).toLocaleString('vi-VN')
                : plan.price
              return (
                <div
                  key={plan.name}
                  style={{
                    border: plan.highlight ? `2px solid ${plan.color}` : '1px solid #e5e7eb',
                    borderRadius: 16,
                    padding: '28px',
                    background: plan.highlight ? '#fff' : '#fff',
                    position: 'relative',
                    boxShadow: plan.highlight ? '0 20px 48px rgba(14,165,160,0.15)' : 'none',
                    transform: plan.highlight ? 'scale(1.03)' : 'scale(1)',
                  }}
                >
                  {plan.badge && (
                    <div style={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', background: plan.color, color: '#fff', fontSize: 11.5, fontWeight: 700, padding: '3px 14px', borderRadius: 9999, whiteSpace: 'nowrap' }}>
                      {plan.badge}
                    </div>
                  )}
                  <div style={{ marginBottom: 20 }}>
                    <h3 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 4px', color: '#0f1117' }}>{plan.name}</h3>
                    <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>{plan.desc}</p>
                  </div>
                  <div style={{ marginBottom: 24 }}>
                    <span style={{ fontSize: 'clamp(28px,3vw,36px)', fontWeight: 800, color: '#0f1117', fontFamily: "'JetBrains Mono', monospace" }}>{displayPrice}₫</span>
                    <span style={{ fontSize: 14, color: '#9ca3af', marginLeft: 4 }}>{plan.period}</span>
                  </div>
                  <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 24px', display: 'grid', gap: 10 }}>
                    {plan.features.map((feat) => (
                      <li key={feat} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 14, color: '#374151' }}>
                        <span style={{ width: 18, height: 18, borderRadius: '50%', background: plan.color + '18', color: plan.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0, marginTop: 1 }}>✓</span>
                        {feat}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={onGetStarted}
                    style={{ width: '100%', padding: '13px', borderRadius: 10, fontSize: 14, fontWeight: 700, border: plan.highlight ? 'none' : `1.5px solid ${plan.color}`, background: plan.highlight ? plan.color : 'transparent', color: plan.highlight ? '#fff' : plan.color, cursor: 'pointer', transition: 'all 0.15s' }}
                    onMouseEnter={e => { if (plan.highlight) e.currentTarget.style.opacity = '0.9'; else { e.currentTarget.style.background = plan.color; e.currentTarget.style.color = '#fff' } }}
                    onMouseLeave={e => { if (plan.highlight) e.currentTarget.style.opacity = '1'; else { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = plan.color } }}
                  >
                    {plan.cta}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* ── Footer CTA ── */}
      <section style={{ padding: 'clamp(60px,8vw,96px) clamp(20px,5vw,80px)', background: 'linear-gradient(135deg, #0f1117, #0e3a3a)', textAlign: 'center' }}>
        <div style={{ maxWidth: 600, margin: '0 auto' }}>
          <h2 style={{ fontSize: 'clamp(28px,4vw,44px)', fontWeight: 800, color: '#fff', marginBottom: 14, letterSpacing: '-0.03em' }}>
            Sẵn sàng mở rộng chuỗi quán?
          </h2>
          <p style={{ fontSize: 16, color: 'rgba(255,255,255,0.6)', marginBottom: 36, lineHeight: 1.6 }}>
            Tham gia cùng hơn 200 chuỗi quán đang vận hành hiệu quả với Nước Ngon POS. Dùng thử miễn phí, không cần thẻ.
          </p>
          <button
            onClick={onGetStarted}
            style={{ background: '#0ea5a0', color: '#fff', border: 'none', borderRadius: 12, padding: '16px 36px', fontSize: 16, fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s', display: 'inline-flex', alignItems: 'center', gap: 10 }}
            onMouseEnter={e => { e.currentTarget.style.background = '#0d9490'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 12px 32px rgba(14,165,160,0.4)' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#0ea5a0'; e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none' }}
          >
            Bắt đầu miễn phí ngay hôm nay <span style={{ fontSize: 20 }}>→</span>
          </button>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer style={{ background: '#0a0c10', padding: '24px clamp(20px,5vw,80px)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ maxWidth: 1100, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 26, height: 26, background: '#0ea5a0', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, fontWeight: 800 }}>N</div>
            <span style={{ fontSize: 13.5, fontWeight: 700, color: 'rgba(255,255,255,0.7)' }}>Nước Ngon POS</span>
          </div>
          <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>© 2026 Nước Ngon POS · Chính sách bảo mật · Điều khoản dịch vụ</span>
        </div>
      </footer>
    </div>
  )
}