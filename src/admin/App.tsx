import { useState } from 'react'
import { SidebarDesktop, SidebarDrawer, BottomNav } from './components/Sidebar'
import type { Scope } from './components/Sidebar'
import Revenue from './views/Revenue'
import Shifts from './views/Shifts'
import Warehouse from './views/Warehouse'
import Employees from './views/Employees'
import Menu from './views/Menu'
import Promotions from './views/Promotions'
import Payroll from './views/Payroll'
import Alerts from './views/Alerts'
import Schedule from './views/Schedule'
import Suppliers from './views/Suppliers'
import Customers from './views/Customers'
import Logs from './views/Logs'
import Import from './views/Import'
import Recipes from './views/Recipes'
import Inventory from './views/Inventory'
import ShopTransfer from './views/ShopTransfer'
import Stores from './views/Stores'
import WebPos from './views/WebPos'
import LandingPage from './views/LandingPage'
import HQDashboard from './views/HQDashboard'
import ChainMonitor from './views/ChainMonitor'
import Invoices from './views/Invoices'
import WIPHandover from './views/WIPHandover'
import Disposal from './views/Disposal'
import VatPeriodManager from './views/VatPeriodManager'
import { stores } from './data/mockData'

export type NavItem = {
  id: string
  label: string
  icon: string
  badge?: number
}

const viewLabels: Record<string, string> = {
  'hq-dashboard':       'Tổng quan chuỗi',
  'hq-monitor':         'Giám sát vận hành realtime',
  'revenue':            'Báo cáo doanh thu & P&L',
  'chain-alerts':       'Giám sát vận hành realtime',
  'chain-logs':         'Log hệ thống chuỗi',
  'chain-staff':        'Quản trị nhân sự chuỗi',
  'vat-settings':       'Kê khai & Quyết toán Thuế VAT',
  'warehouse':          'Kho Tổng Trung Tâm',
  'warehouse-transfer': 'Lệnh điều chuyển kho',
  'warehouse-audit':    'Kiểm kê kho tổng',
  'warehouse-disposal': 'Hủy kho & Trả hàng NCC',
  'import':             'Nhập kho từ NCC',
  'menu':               'Sản phẩm, Topping & Bảng giá',
  'recipes':            'Công thức & Định lượng (BOM)',
  'promotions':         'Khuyến mãi & Voucher',
  'stores':             'Quản lý Cửa hàng',
  'suppliers':          'Nhà cung cấp',
  'dashboard':          'Dashboard',
  'shifts':             'Quản lí ca làm & Két tiền',
  'invoices':           'Lịch sử hóa đơn & Hủy đơn',
  'wip-handover':       'Bàn giao quầy & Hao hụt ca',
  'shop-stock':         'Kho tại quán',
  'inventory':          'Kiểm kê kho định kỳ',
  'disposal':           'Báo hủy kho & Đổ vỡ',
  'employees':          'Nhân viên',
  'toppings':           'Topping',
  'ingredients':        'Nguyên liệu',
  'payroll':            'Chấm công & Chấm lương',
  'alerts':             'Cảnh báo & Log thao tác',
  'schedule':           'Lịch làm việc tuần',
  'customers':          'Khách hàng',
  'logs':               'Log hệ thống',
  'products-report':    'Báo cáo doanh thu & P&L',
  'webpos':             'Tạo hóa đơn nhanh (POS)',
}

const retailStores = stores.filter(s => s.type === 'retail')

export default function App() {
  const [view, setView] = useState('landing')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [scope, setScope] = useState<Scope>('hq')

  const navigate = (id: string) => { 
    setView(id)
    setDrawerOpen(false) 
  }

  const handleScopeChange = (s: Scope) => {
    setScope(s)
    if (s === 'hq') {
      navigate('hq-dashboard')
    } else {
      navigate('invoices')
    }
  }

  if (view === 'landing') {
    return <LandingPage onGetStarted={() => { setScope('hq'); navigate('hq-dashboard') }} />
  }

  const selectedStore = typeof scope === 'number' ? (stores.find(s => s.id === scope) ?? retailStores[0]) : null
  const storeId = typeof scope === 'number' ? scope : (retailStores[0]?.id ?? 2)
  const storeName = selectedStore?.name ?? retailStores[0]?.name ?? ''
  const storeStaff = selectedStore?.staff ?? []

  const topbarSubtitle = scope === 'hq' ? '🌐 Toàn hệ thống' : `🏬 ${storeName}`

  const renderView = () => {
    if (view === 'hq-dashboard')       return <HQDashboard onNav={navigate} />
    if (view === 'hq-monitor' || view === 'chain-alerts') return <ChainMonitor />
    if (view === 'revenue')            return <Revenue storeId={scope === 'hq' ? undefined : storeId} storeName={storeName} />
    if (view === 'recipes')            return <Recipes />
    if (view === 'chain-logs')         return <Logs />
    if (view === 'chain-staff')        return <Employees />
    if (view === 'vat-settings')       return <VatPeriodManager />
    if (view === 'warehouse-transfer') return <Warehouse />
    if (view === 'warehouse-audit')    return <Inventory />
    if (view === 'warehouse-disposal') return <Disposal isHQMode={true} currentStoreId={1} currentStoreName="Kho Tổng Trung Tâm" />
    if (view === 'promotions')         return <Promotions />
    if (view === 'invoices')           return <Invoices storeName={storeName} />
    if (view === 'wip-handover')       return <WIPHandover storeName={storeName} />
    if (view === 'disposal')           return <Disposal currentStoreId={storeId} currentStoreName={storeName} isHQMode={scope === 'hq'} />

    switch (view) {
      case 'shifts':          return <Shifts storeId={storeId} storeName={storeName} />
      case 'warehouse':       return <Warehouse />
      case 'shop-stock':      return <ShopTransfer storeId={storeId} storeName={storeName} />
      case 'import':          return <Import />
      case 'inventory':       return <Inventory />
      case 'employees':       return <Employees />
      case 'menu':            return <Menu storeId={storeId} storeName={storeName} />
      case 'payroll':         return <Payroll />
      case 'alerts':          return <Alerts />
      case 'schedule':        return <Schedule storeId={storeId} storeName={storeName} storeStaff={storeStaff} />
      case 'suppliers':       return <Suppliers />
      case 'customers':       return <Customers />
      case 'logs':            return <Logs />
      case 'stores':          return <Stores />
      case 'webpos':          return scope !== 'hq' ? <WebPos /> : <HQDashboard onNav={navigate} />
      default:                return scope === 'hq' ? <HQDashboard onNav={navigate} /> : <Invoices storeName={storeName} />
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: '#f8fafc' }}>
      <SidebarDesktop active={view} onNav={navigate} scope={scope} onScopeChange={handleScopeChange} />
      <SidebarDrawer active={view} onNav={navigate} open={drawerOpen} onClose={() => setDrawerOpen(false)} scope={scope} onScopeChange={handleScopeChange} />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0, width: '100%', height: '100%' }}>
        <div className="topbar">
          <button
            onClick={() => setDrawerOpen(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#374151', padding: '4px 6px', lineHeight: 1, display: 'flex', alignItems: 'center' }}
            aria-label="Mở menu"
          >
            ☰
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
            <div style={{ width: 26, height: 26, background: 'linear-gradient(135deg,#00a884,#059669)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, fontWeight: 700 }}>N</div>
            <div style={{ minWidth: 0 }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#0f1117', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {viewLabels[view] ?? 'Nước Ngon POS'}
              </span>
              <span style={{ fontSize: 11, color: '#00a884', fontWeight: 600, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {topbarSubtitle}
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              onClick={() => navigate(scope === 'hq' ? 'hq-monitor' : 'shifts')}
              style={{ position: 'relative', background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: '#6b7280', padding: '4px', lineHeight: 1 }}
              aria-label="Cảnh báo"
            >
              ⚑
              <span style={{ position: 'absolute', top: 0, right: 0, width: 14, height: 14, background: '#ef4444', borderRadius: 9999, fontSize: 9, fontWeight: 700, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>4</span>
            </button>
          </div>
        </div>

        <main style={{
          flex: 1,
          width: '100%',
          maxWidth: 'none',
          overflowY: view === 'webpos' ? 'hidden' : 'auto',
          background: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box'
        }}>
          {renderView()}
        </main>
      </div>

      <BottomNav active={view} onNav={navigate} scope={scope} />
    </div>
  )
}