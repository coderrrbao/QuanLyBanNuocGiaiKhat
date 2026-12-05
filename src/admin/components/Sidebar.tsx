import { useState } from 'react'
import type { NavItem } from '../App'
import type { Store } from '../data/mockData'

export type Scope = 'hq' | number

const hqSections: { label: string; emoji: string; items: NavItem[] }[] = [
  {
    label: 'Quản trị chuỗi',
    emoji: '📊',
    items: [
      { id: 'hq-dashboard', label: 'Tổng quan chuỗi',        icon: '◈' },
      { id: 'invoices',     label: 'Lịch sử hóa đơn & Hủy đơn', icon: '▦' },
      { id: 'revenue',      label: 'Báo cáo doanh thu & P&L', icon: '💰' },
      { id: 'operating-expenses', label: 'Chi phí vận hành', icon: '₫' },
      { id: 'hq-monitor',   label: 'Giám sát vận hành',       icon: '◉', badge: 4 },
      { id: 'alerts',       label: 'Cảnh báo & Rủi ro',       icon: '⚑' },
      { id: 'chain-logs',   label: 'Nhật ký thao tác',        icon: '▤' },
      { id: 'chain-staff',  label: 'Quản trị nhân sự chuỗi',  icon: '◎' },
      { id: 'accounts',     label: 'Quản lý tài khoản',       icon: '👤' },
    ],
  },
  {
    label: 'Quản lý kho',
    emoji: '📦',
    items: [
      { id: 'warehouse',          label: 'Quản lý kho',             icon: '▣' },
      { id: 'import',             label: 'Nhập kho từ NCC',          icon: '+' },
      { id: 'warehouse-transfer', label: 'Điều chuyển kho',          icon: '⇄' },
      { id: 'warehouse-audit',    label: 'Kiểm kê kho tổng',        icon: '≡' },
      { id: 'warehouse-disposal', label: 'Hủy kho & Hao hụt',       icon: '✕' },
    ],
  },
  {
    label: 'Cấu hình chuỗi',
    emoji: '⚙️',
    items: [
      { id: 'menu',         label: 'Sản phẩm & Menu chuẩn',    icon: '☰' },
      { id: 'branch-prices', label: 'Bảng giá theo chi nhánh', icon: '🏷️' },
      { id: 'recipes',      label: 'Công thức & Định lượng',   icon: '📋' },
      { id: 'ingredients',  label: 'Quản lý nguyên liệu',      icon: '🧪' },
      { id: 'promotions',   label: 'Khuyến mãi & Voucher',     icon: '🎁' },
      { id: 'stores',       label: 'Quản lý cửa hàng',         icon: '🏪' },
      { id: 'suppliers',    label: 'Nhà cung cấp',             icon: '⊟' },
      { id: 'customers',    label: 'Khách hàng & Hạng thành viên', icon: '♙' },
    ],
  },
]

const branchSections: { label: string; emoji: string; items: NavItem[] }[] = [
  {
    label: 'Bán hàng & Đơn hàng',
    emoji: '📈',
    items: [
      { id: 'invoices', label: 'Lịch sử hóa đơn & Hủy đơn', icon: '▦' },
      { id: 'operating-expenses', label: 'Chi phí vận hành', icon: '₫' },
    ],
  },
  {
    label: 'Ca làm & Nhân sự',
    emoji: '👥',
    items: [
      { id: 'schedule',     label: 'Lịch làm việc tuần',         icon: '▤' },
      { id: 'shifts',       label: 'Quản lí phiên ca & Két tiền', icon: '◷' },
      { id: 'payroll',      label: 'Chấm công & Chấm lương',     icon: '₫' },
    ],
  },
  {
    label: 'Kho tại quán',
    emoji: '📦',
    items: [
      { id: 'shop-stock', label: 'Kho cửa hàng & quầy', icon: '▤' },
      { id: 'transfer-confirm', label: 'Xác nhận điều chuyển', icon: '⇄', badge: 2 },
      { id: 'inventory',  label: 'Kiểm kê kho chi nhánh',  icon: '≡' },
      { id: 'counter-inventory-audit', label: 'Kiểm kê kho quầy', icon: '≋' },
      { id: 'disposal',   label: 'Báo hủy kho & Đổ vỡ', icon: '✕', badge: 1 },
    ],
  },
]

export const managerViewIds = new Set([
  'invoices',
  'operating-expenses',
  'shifts',
  'shop-stock',
  'transfer-confirm',
  'inventory',
  'counter-inventory-audit',
  'disposal',
])

const managerSections: { label: string; emoji: string; items: NavItem[] }[] = [
  {
    label: 'Bán hàng & Đơn hàng',
    emoji: '📈',
    items: [
      { id: 'invoices', label: 'Lịch sử hóa đơn & Hủy đơn', icon: '▦' },
      { id: 'operating-expenses', label: 'Chi phí vận hành', icon: '₫' },
    ],
  },
  {
    label: 'Ca làm',
    emoji: '👥',
    items: [
      { id: 'shifts', label: 'Quản lí phiên ca & Két tiền', icon: '◷' },
    ],
  },
  {
    label: 'Quản lý kho chi nhánh',
    emoji: '📦',
    items: [
      { id: 'shop-stock', label: 'Tồn kho & cấp hàng ra quầy', icon: '▤' },
      { id: 'transfer-confirm', label: 'Nhận hàng điều chuyển', icon: '⇄' },
      { id: 'inventory', label: 'Kiểm kê kho chi nhánh', icon: '≡' },
      { id: 'counter-inventory-audit', label: 'Kiểm kê kho quầy', icon: '≋' },
      { id: 'disposal', label: 'Báo hủy kho & hao hụt', icon: '✕' },
    ],
  },
]

interface Props {
  active: string
  onNav: (id: string) => void
  onLogout: () => void
  onClose?: () => void
  scope: Scope
  onScopeChange: (s: Scope) => void
  branches: Store[]
  branchesLoading: boolean
  branchesError: string
  onRetryBranches: () => void
  managerMode: boolean
}

function ScopeSelector({
  scope,
  onScopeChange,
  branches,
  branchesLoading,
  branchesError,
  onRetryBranches,
}: Pick<Props, 'scope' | 'onScopeChange' | 'branches' | 'branchesLoading' | 'branchesError' | 'onRetryBranches'>) {
  const [open, setOpen] = useState(false)
  const retailBranches = branches.filter(store => store.type === 'retail')
  const isHQ = scope === 'hq'
  const selectedStore = typeof scope === 'number' ? retailBranches.find(store => store.id === scope) : null

  const label = isHQ ? 'Toàn hệ thống' : (selectedStore?.name ?? 'Chi nhánh')
  const icon = isHQ ? '🌐' : '🏬'
  const sub = isHQ ? 'Trụ sở chính & Kho tổng' : (selectedStore?.code ?? '')

  const select = (s: Scope) => { onScopeChange(s); setOpen(false) }

  return (
    <div style={{ padding: '10px 12px', borderBottom: '1px solid #f3f4f6', flexShrink: 0, position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px',
          background: '#f8fafc', border: '1.5px solid #e5e7eb', borderRadius: 8,
          cursor: 'pointer', textAlign: 'left', transition: 'border-color 0.15s',
        }}
      >
        <span style={{ fontSize: 15, flexShrink: 0 }}>{icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#0f1117', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
            {label}
          </div>
          <div style={{ fontSize: 10, color: '#9ca3af', lineHeight: 1.3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sub}</div>
        </div>
        <span style={{ fontSize: 9, color: '#9ca3af', flexShrink: 0, display: 'inline-block', transition: 'transform 0.15s', transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
      </button>

      {open && (
        <>
          <div style={{ position: 'fixed', inset: 0, zIndex: 49 }} onClick={() => setOpen(false)} />
          <div style={{
            position: 'absolute', top: 'calc(100% - 2px)', left: 12, right: 12, zIndex: 50,
            background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 10,
            boxShadow: '0 8px 28px rgba(0,0,0,0.13)', overflow: 'hidden', marginTop: 4,
          }}>
            <div style={{ padding: '6px 12px 2px', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#c4c9d4' }}>
              Trụ sở chính
            </div>
            <button
              onClick={() => select('hq')}
              style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: isHQ ? '#ecfdf5' : 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
            >
              <span style={{ fontSize: 14 }}>🌐</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: isHQ ? 700 : 500, color: isHQ ? '#065f46' : '#374151', lineHeight: 1.3 }}>Toàn hệ thống</div>
                <div style={{ fontSize: 10.5, color: '#9ca3af' }}>HQ & Kho tổng trung tâm</div>
              </div>
              {isHQ && <span style={{ fontSize: 11, color: '#10b981', flexShrink: 0 }}>✓</span>}
            </button>

            <div style={{ height: 1, background: '#f3f4f6', margin: '2px 0' }} />

            <div style={{ padding: '6px 12px 2px', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#c4c9d4' }}>
              Cửa hàng chi nhánh
            </div>
            {branchesLoading && (
              <div role="status" style={{ padding: '10px 12px', color: '#64748b', fontSize: 12 }}>
                Đang tải danh sách chi nhánh...
              </div>
            )}
            {!branchesLoading && branchesError && (
              <div role="alert" style={{ padding: '9px 12px', color: '#b91c1c', fontSize: 11.5 }}>
                <div>{branchesError}</div>
                <button type="button" onClick={onRetryBranches} style={{ marginTop: 6, padding: 0, border: 'none', background: 'none', color: '#0369a1', fontSize: 11.5, fontWeight: 700, cursor: 'pointer' }}>
                  Tải lại danh sách
                </button>
              </div>
            )}
            {!branchesLoading && !branchesError && retailBranches.length === 0 && (
              <div style={{ padding: '10px 12px', color: '#64748b', fontSize: 12 }}>
                Chưa có chi nhánh trong cơ sở dữ liệu.
              </div>
            )}
            {!branchesLoading && !branchesError && retailBranches.map(store => {
              const isActive = scope === store.id
              return (
                <button
                  key={store.id}
                  onClick={() => select(store.id)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 8, padding: '7px 12px', background: isActive ? '#f0f9ff' : 'transparent', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: store.status === 'active' ? '#10b981' : '#9ca3af', flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: isActive ? 700 : 500, color: isActive ? '#0369a1' : '#374151', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.3 }}>
                      {store.name}
                    </div>
                    <div style={{ fontSize: 10.5, color: '#9ca3af' }}>{store.code} · {store.address?.split(',')[0] ?? ''}</div>
                  </div>
                  {isActive && <span style={{ fontSize: 11, color: '#0ea5e0', flexShrink: 0 }}>✓</span>}
                </button>
              )
            })}
            <div style={{ height: 6 }} />
          </div>
        </>
      )}
    </div>
  )
}

function NavContent({
  active,
  onNav,
  onLogout,
  onClose,
  scope,
  onScopeChange,
  branches,
  branchesLoading,
  branchesError,
  onRetryBranches,
  managerMode,
}: Props) {
  const handleNav = (id: string) => { onNav(id); onClose?.() }
  const isHQ = scope === 'hq'
  const sections = managerMode ? managerSections : isHQ ? hqSections : branchSections

  return (
    <>
      <style>{`
        .sidebar-no-scroll {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .sidebar-no-scroll::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid #f3f4f6', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, background: 'linear-gradient(135deg,#0ea5a0,#0d9490)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 16, fontWeight: 700, flexShrink: 0 }}>N</div>
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f1117' }}>Nước Ngon Admin</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>{isHQ ? 'Quản trị chuỗi F&B' : 'Quản lí cơ sở'}</div>
          </div>
        </div>
      </div>

      {!managerMode && (
        <ScopeSelector
          scope={scope}
          onScopeChange={(s) => { onScopeChange(s); handleNav(s === 'hq' ? 'hq-dashboard' : 'invoices') }}
          branches={branches}
          branchesLoading={branchesLoading}
          branchesError={branchesError}
          onRetryBranches={onRetryBranches}
        />
      )}

      <nav className="sidebar-no-scroll" style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
        {sections.map((section) => (
          <div key={section.label} style={{ marginBottom: 4 }}>
            <div style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#d1d5db', padding: '8px 12px 3px', display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 11 }}>{section.emoji}</span>
              <span>{section.label}</span>
            </div>
            {section.items.map((item) => (
              <button
                key={item.id}
                className={`sidebar-link${active === item.id ? ' active' : ''}`}
                onClick={() => handleNav(item.id)}
                style={{ width: '100%', background: 'none', border: 'none', textAlign: 'left' }}
              >
                <span style={{ fontSize: 12, width: 16, textAlign: 'center', flexShrink: 0, fontFamily: 'monospace' }}>{item.icon}</span>
                <span style={{ flex: 1, fontSize: 13 }}>{item.label}</span>
                {item.badge ? (
                  <span style={{ background: '#ef4444', color: '#fff', borderRadius: 9999, fontSize: 10, fontWeight: 700, padding: '1px 6px', minWidth: 18, textAlign: 'center' }}>{item.badge}</span>
                ) : null}
              </button>
            ))}
          </div>
        ))}
      </nav>

      <div style={{ padding: '12px 16px', borderTop: '1px solid #f3f4f6', flexShrink: 0 }}>
        <div style={{ fontSize: 10, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>Đăng nhập bởi</div>
        <div style={{ fontSize: 13.5, fontWeight: 600, color: '#374151' }}>
          {managerMode ? 'Quản lý chi nhánh' : 'Nguyễn Văn Chủ'}
        </div>
        <div style={{ fontSize: 11, color: '#9ca3af' }}>
          {managerMode ? 'Quyền trong chi nhánh được gán' : 'Chủ chuỗi · Toàn quyền'}
        </div>
        <button
          type="button"
          onClick={onLogout}
          aria-label="Đăng xuất"
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginTop: 12,
            padding: '9px 10px',
            border: '1px solid #fecaca',
            borderRadius: 8,
            background: '#fef2f2',
            color: '#b91c1c',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span aria-hidden="true">↪</span>
          Đăng xuất
        </button>
      </div>
    </>
  )
}

export function SidebarDesktop({
  active,
  onNav,
  onLogout,
  scope,
  onScopeChange,
  branches,
  branchesLoading,
  branchesError,
  onRetryBranches,
  managerMode,
}: Props) {
  return (
    <aside className="sidebar-desktop">
      <NavContent
        active={active}
        onNav={onNav}
        onLogout={onLogout}
        scope={scope}
        onScopeChange={onScopeChange}
        branches={branches}
        branchesLoading={branchesLoading}
        branchesError={branchesError}
        onRetryBranches={onRetryBranches}
        managerMode={managerMode}
      />
    </aside>
  )
}

export function SidebarDrawer({
  active,
  onNav,
  onLogout,
  open,
  onClose,
  scope,
  onScopeChange,
  branches,
  branchesLoading,
  branchesError,
  onRetryBranches,
  managerMode,
}: Props & { open: boolean; onClose: () => void }) {
  return (
    <>
      <div className={`drawer-overlay${open ? ' open' : ''}`} onClick={onClose} />
      <aside className={`sidebar-drawer${open ? ' open' : ''}`}>
        <NavContent
          active={active}
          onNav={onNav}
          onLogout={onLogout}
          onClose={onClose}
          scope={scope}
          onScopeChange={onScopeChange}
          branches={branches}
          branchesLoading={branchesLoading}
          branchesError={branchesError}
          onRetryBranches={onRetryBranches}
          managerMode={managerMode}
        />
      </aside>
    </>
  )
}

const hqBottom: NavItem[] = [
  { id: 'hq-dashboard', label: 'Chuỗi',    icon: '◈' },
  { id: 'revenue',      label: 'Doanh thu', icon: '💰' },
  { id: 'operating-expenses', label: 'Chi phí', icon: '₫' },
  { id: 'hq-monitor',   label: 'Giám sát',  icon: '◉', badge: 4 },
  { id: 'warehouse',    label: 'Quản lý kho',  icon: '▣' },
  { id: 'stores',       label: 'Cửa hàng',  icon: '🏪' },
]

const branchBottom: NavItem[] = [
  { id: 'operating-expenses', label: 'Chi phí', icon: '₫' },
  { id: 'invoices', label: 'Hóa đơn', icon: '▦' },
  { id: 'shifts',   label: 'Ca làm',  icon: '◷' },
  { id: 'schedule', label: 'Lịch',    icon: '▤' },
  { id: 'shop-stock', label: 'Kho cửa hàng & quầy', icon: '▤' },
  { id: 'disposal', label: 'Hủy kho', icon: '✕', badge: 1 },
]

export function BottomNav({ active, onNav, scope, managerMode }: {
  active: string
  onNav: (id: string) => void
  scope: Scope
  managerMode: boolean
}) {
  const managerBottom: NavItem[] = [
    { id: 'invoices', label: 'Hóa đơn', icon: '▦' },
    { id: 'operating-expenses', label: 'Chi phí', icon: '₫' },
    { id: 'shifts', label: 'Ca làm', icon: '◷' },
    { id: 'shop-stock', label: 'Kho & cấp quầy', icon: '▤' },
    { id: 'transfer-confirm', label: 'Nhận hàng', icon: '⇄' },
    { id: 'inventory', label: 'Kiểm kê', icon: '≡' },
  ]
  const items = managerMode
    ? managerBottom
    : scope === 'hq' ? hqBottom : branchBottom
  return (
    <nav className="bottom-nav">
      {items.map(item => (
        <button
          key={item.id}
          className={`bottom-nav-btn${active === item.id ? ' active' : ''}`}
          onClick={() => onNav(item.id)}
        >
          <span>{item.icon}</span>
          <span>{item.label}</span>
        </button>
      ))}
    </nav>
  )
}

export default SidebarDesktop