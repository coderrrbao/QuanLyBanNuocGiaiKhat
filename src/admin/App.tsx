'use client'

import { useEffect, useState } from 'react'
import { SidebarDesktop, SidebarDrawer, BottomNav, managerViewIds } from './components/Sidebar'
import type { Scope } from './components/Sidebar'
import Revenue from './views/Revenue'
import Shifts from './views/Shifts'
import Warehouse from './views/Warehouse'
import WarehouseTransfer from './views/WarehouseTransfer'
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
import Ingredients from './views/Ingredients'
import Inventory from './views/Inventory'
import CounterInventoryAudit from './views/CounterInventoryAudit'
import ShopTransfer from './views/ShopTransfer'
import Stores from './views/Stores'
import HQDashboard from './views/HQDashboard'
import ChainMonitor from './views/ChainMonitor'
import Invoices from './views/Invoices'
import Disposal from './views/Disposal'
import LoginView from './views/LoginView'
import Accounts from './views/Accounts'
import TransferConfirm from './views/TransferConfirm'
import OperatingExpenses from './views/OperatingExpenses'
import type { Store } from './data/mockData'
import { authStore, branch, clearAdminToken } from './lib/api'

export type NavItem = {
  id: string
  label: string
  icon: string
  badge?: number
}

function getInitialView(roleCode: string | undefined, requestedView: string) {
  if (roleCode === 'MANAGER') {
    return managerViewIds.has(requestedView) ? requestedView : 'operating-expenses'
  }
  return requestedView === 'login' || requestedView === 'landing' ? 'hq-dashboard' : requestedView
}

const viewLabels: Record<string, string> = {
  'hq-dashboard':       'Tổng quan chuỗi',
  'hq-monitor':         'Giám sát vận hành theo ngưỡng',
  'revenue':            'Báo cáo doanh thu & P&L',
  'operating-expenses': 'Chi phí vận hành',
  'chain-alerts':       'Giám sát vận hành theo ngưỡng',
  'chain-logs':         'Log hệ thống chuỗi',
  'chain-staff':        'Quản trị nhân sự chuỗi',
  'accounts':           'Quản lý tài khoản',
  'warehouse':          'Quản lý kho',
  'store-warehouse':    'Kho cửa hàng & quầy',
  'warehouse-transfer': 'Điều chuyển kho',
  'warehouse-audit':    'Kiểm kê kho tổng',
  'warehouse-disposal': 'Hủy kho & Hao hụt',
  'import':             'Nhập kho từ NCC',
  'menu':               'Sản phẩm, Topping & Bảng giá',
  'branch-prices':      'Bảng giá theo chi nhánh',
  'recipes':            'Công thức & Định lượng (BOM)',
  'promotions':         'Khuyến mãi & Voucher',
  'stores':             'Quản lý Cửa hàng',
  'suppliers':          'Nhà cung cấp',
  'dashboard':          'Dashboard',
  'shifts':             'Quản lí ca làm & Két tiền',
  'invoices':           'Lịch sử hóa đơn & Hủy đơn',
  'shop-stock':         'Kho cửa hàng & quầy',
  'inventory':          'Kiểm kê kho định kỳ',
  'counter-inventory-audit': 'Kiểm kê kho quầy',
  'disposal':           'Báo hủy kho & Đổ vỡ',
  'employees':          'Nhân viên',
  'toppings':           'Topping',
  'ingredients':        'Quản lý nguyên liệu',
  'payroll':            'Chấm công & Chấm lương',
  'alerts':             'Cảnh báo & Log thao tác',
  'schedule':           'Lịch làm việc tuần',
  'customers':          'Khách hàng & Hạng thành viên',
  'logs':               'Log hệ thống',
  'products-report':    'Báo cáo doanh thu & P&L',
  'transfer-confirm':   'Xác nhận điều chuyển kho',
}

export default function App({ initialView = 'login' }: { initialView?: string }) {
  const [authenticated, setAuthenticated] = useState(false)
  const [identity, setIdentity] = useState(() => authStore.getIdentity())
  const [authRestored, setAuthRestored] = useState(false)
  const [view, setView] = useState(() => getInitialView(identity?.roleCode, initialView))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [scope, setScope] = useState<Scope>('hq')
  const [branches, setBranches] = useState<Store[]>([])
  const [branchesLoading, setBranchesLoading] = useState(false)
  const [branchesError, setBranchesError] = useState('')
  const [branchReloadKey, setBranchReloadKey] = useState(0)
  const retailBranches = branches.filter(store => store.type === 'retail')
  const defaultRetailBranch = retailBranches.find(store => store.status === 'active') ?? retailBranches[0]

  useEffect(() => {
    const token = authStore.getToken()
    const currentIdentity = token === null ? null : authStore.getIdentity()
    if (token !== null && currentIdentity === null) clearAdminToken()
    setIdentity(currentIdentity)
    setAuthenticated(token !== null && currentIdentity !== null)
    if (currentIdentity?.roleCode === 'MANAGER' && currentIdentity.branchId !== null) {
      setScope(currentIdentity.branchId)
    }
    setAuthRestored(true)
  }, [])

  useEffect(() => {
    if (!authenticated || identity?.roleCode === 'MANAGER') {
      setBranches([])
      setBranchesError('')
      setBranchesLoading(false)
      return
    }

    let active = true
    setBranchesLoading(true)
    setBranchesError('')
    branch.findAll({ page: 1, limit: 100 })
      .then(result => {
        if (active) setBranches(result.data)
      })
      .catch(cause => {
        if (active) setBranchesError(cause instanceof Error ? cause.message : 'Không tải được danh sách chi nhánh.')
      })
      .finally(() => {
        if (active) setBranchesLoading(false)
      })

    return () => {
      active = false
    }
  }, [authenticated, branchReloadKey, identity?.roleCode])

  useEffect(() => {
    const currentIdentity = authStore.getIdentity()
    const destination = getInitialView(currentIdentity?.roleCode, initialView)
    setView(destination)
    if (
      currentIdentity?.roleCode === 'MANAGER'
      && destination !== initialView
      && typeof window !== 'undefined'
    ) {
      window.history.replaceState(null, '', `/${destination}`)
    }
  }, [initialView])

  const navigate = (id: string) => {
    const destination = identity?.roleCode === 'MANAGER' && !managerViewIds.has(id)
      ? 'operating-expenses'
      : id
    setView(destination)
    setDrawerOpen(false)
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', destination === 'hq-dashboard' ? '/' : `/${destination}`)
    }
  }

  const handleScopeChange = (s: Scope) => {
    if (identity?.roleCode === 'MANAGER') return
    setScope(s)
    if (s === 'hq') {
      navigate('hq-dashboard')
    } else {
      navigate('invoices')
    }
  }

  const reloadBranches = () => setBranchReloadKey(value => value + 1)

  const handleLogout = () => {
    clearAdminToken()
    setAuthenticated(false)
    setIdentity(null)
    setScope('hq')
    setView('hq-dashboard')
    setDrawerOpen(false)
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', '/')
    }
  }

  if (!authRestored) {
    return (
      <div role="status" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#64748b' }}>
        Đang khôi phục phiên đăng nhập...
      </div>
    )
  }

  if (identity?.roleCode === 'MANAGER' && identity.branchId === null) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, color: '#334155' }}>
        <div style={{ textAlign: 'center' }}>
          <p>Tài khoản quản lý chưa được gán chi nhánh.</p>
          <button type="button" onClick={handleLogout}>Đăng xuất</button>
        </div>
      </div>
    )
  }

  if (!authenticated) {
    return (
      <LoginView
        onSuccess={() => {
          const currentIdentity = authStore.getIdentity()
          setIdentity(currentIdentity)
          setAuthenticated(true)
          if (currentIdentity?.roleCode === 'MANAGER' && currentIdentity.branchId !== null) {
            setScope(currentIdentity.branchId)
            setView('operating-expenses')
            if (typeof window !== 'undefined') window.history.replaceState(null, '', '/operating-expenses')
          } else {
            navigate('hq-dashboard')
          }
        }}
      />
    )
  }

  const selectedStore = typeof scope === 'number'
    ? (retailBranches.find(store => store.id === scope) ?? defaultRetailBranch)
    : null
  const storeId = typeof scope === 'number' ? scope : (defaultRetailBranch?.id ?? 2)
  const storeName = selectedStore?.name ?? defaultRetailBranch?.name ?? ''
  const managerMode = identity?.roleCode === 'MANAGER'
  const managerBranchId = identity?.roleCode === 'MANAGER' ? identity.branchId : null
  const topbarSubtitle = managerMode
    ? `🏬 ${managerBranchId === null
      ? 'Chưa được gán chi nhánh'
      : identity?.branchName ?? `Chi nhánh #${managerBranchId}`}`
    : scope === 'hq' ? '🌐 Toàn hệ thống' : `🏬 ${storeName}`

  const renderView = () => {
    if (managerMode) {
      if (managerBranchId === null) {
        return null
      }
      if (view === 'counter-inventory-audit') {
        return <CounterInventoryAudit
          branchId={managerBranchId}
          branchName={branches.find(store => store.id === managerBranchId)?.name ?? `Chi nhánh #${managerBranchId}`}
        />
      }
      if (view === 'invoices') {
        return <Invoices
          branchId={managerBranchId}
          storeName={branches.find(store => store.id === managerBranchId)?.name ?? `Chi nhánh #${managerBranchId}`}
        />
      }
      if (view === 'operating-expenses') {
        return <OperatingExpenses branchId={managerBranchId} managerMode currentEmployeeId={identity?.employeeId ?? null} />
      }
      if (view === 'shifts') {
        return <Shifts storeId={managerBranchId} storeName={`Chi nhánh #${managerBranchId}`} />
      }
      if (view === 'transfer-confirm') {
        return <TransferConfirm
          storeId={managerBranchId}
          storeName={identity?.branchName ?? `Chi nhánh #${managerBranchId}`}
        />
      }
      if (view === 'shop-stock') {
        return <ShopTransfer
          branchId={managerBranchId}
          branchName={identity?.branchName ?? `Chi nhánh #${managerBranchId}`}
          onAudit={() => navigate('inventory')}
        />
      }
      if (view === 'inventory') {
        return <Inventory storeId={managerBranchId} storeName={identity?.branchName ?? `Chi nhánh #${managerBranchId}`} />
      }
      if (view === 'disposal') {
        return <Disposal
          currentStoreId={managerBranchId}
          currentStoreName={identity?.branchName ?? `Chi nhánh #${managerBranchId}`}
          isHQMode={false}
        />
      }
      return <OperatingExpenses branchId={managerBranchId} managerMode currentEmployeeId={identity?.employeeId ?? null} />
    }
    if (view === 'operating-expenses') {
      return <OperatingExpenses branchId={scope === 'hq' ? undefined : storeId} />
    }
    if (view === 'hq-dashboard')       return <HQDashboard onNav={navigate} />
    if (view === 'hq-monitor' || view === 'chain-alerts') return <ChainMonitor
      branchId={scope === 'hq' ? undefined : storeId}
      managerMode={managerMode}
    />
    if (view === 'revenue')            return <Revenue storeId={scope === 'hq' ? undefined : storeId} storeName={storeName} />
    if (view === 'recipes')            return <Recipes />
    if (view === 'ingredients')        return <Ingredients />
    if (view === 'branch-prices')      return <Menu storeId={storeId} storeName={storeName} initialTab="store-prices" />
    if (view === 'chain-logs')         return <Logs />
    if (view === 'chain-staff')        return <Employees />
    if (view === 'accounts')           return <Accounts />
    if (view === 'warehouse-transfer') return <WarehouseTransfer />
    if (view === 'warehouse-audit')    return <Inventory />
    if (view === 'warehouse-disposal') return <Disposal isHQMode={true} currentStoreId={1} currentStoreName="Kho Tổng Trung Tâm" />
    if (view === 'promotions')         return <Promotions />
    if (view === 'invoices')           return <Invoices
      branchId={scope === 'hq' ? undefined : storeId}
      storeName={scope === 'hq' ? 'Toàn hệ thống' : storeName}
    />
    if (view === 'disposal')           return <Disposal currentStoreId={storeId} currentStoreName={storeName} isHQMode={scope === 'hq'} />
    if (view === 'counter-inventory-audit') return <CounterInventoryAudit branchId={storeId} branchName={storeName} />

    switch (view) {
      case 'shifts':          return <Shifts storeId={storeId} storeName={storeName} />
      case 'warehouse':       return <Warehouse
        onImport={() => navigate('import')}
        onDisposal={() => navigate('warehouse-disposal')}
        onTransfer={() => navigate('warehouse-transfer')}
      />
      case 'store-warehouse':
      case 'shop-stock':      return <ShopTransfer
        branchId={storeId}
        branchName={scope === 'hq' ? defaultRetailBranch?.name ?? storeName : storeName}
      />
      case 'transfer-confirm': return <TransferConfirm storeId={storeId} storeName={storeName} />
      case 'import':          return <Import />
      case 'inventory':       return <Inventory storeId={scope === 'hq' ? undefined : storeId} storeName={scope === 'hq' ? undefined : storeName} />
      case 'employees':       return <Employees />
      case 'menu':            return <Menu storeId={storeId} storeName={storeName} />
      case 'payroll':         return <Payroll />
      case 'alerts':          return <Alerts onNav={navigate} />
      case 'schedule':        return <Schedule storeId={storeId} />
      case 'suppliers':       return <Suppliers />
      case 'customers':       return <Customers />
      case 'logs':            return <Logs />
      case 'stores':          return <Stores />
      default:                return scope === 'hq'
        ? <HQDashboard onNav={navigate} />
        : <Invoices branchId={storeId} storeName={storeName} />
    }
  }

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw', overflow: 'hidden', background: '#f8fafc' }}>
      <SidebarDesktop
        active={view}
        onNav={navigate}
        onLogout={handleLogout}
        scope={scope}
        onScopeChange={handleScopeChange}
        branches={branches}
        branchesLoading={branchesLoading}
        branchesError={branchesError}
        onRetryBranches={reloadBranches}
        managerMode={managerMode}
      />
      <SidebarDrawer
        active={view}
        onNav={navigate}
        onLogout={handleLogout}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        scope={scope}
        onScopeChange={handleScopeChange}
        branches={branches}
        branchesLoading={branchesLoading}
        branchesError={branchesError}
        onRetryBranches={reloadBranches}
        managerMode={managerMode}
      />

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
                {viewLabels[view] ?? 'Nước Ngon Admin'}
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
            <button
              onClick={handleLogout}
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                border: '1px solid #fecaca',
                borderRadius: 8,
                background: '#fef2f2',
                color: '#b91c1c',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 700,
                padding: '6px 9px',
                lineHeight: 1,
                whiteSpace: 'nowrap',
              }}
              aria-label="Đăng xuất"
            >
              <span aria-hidden="true">↪</span>
              Đăng xuất
            </button>
          </div>
        </div>

        <main style={{
          flex: 1,
          width: '100%',
          maxWidth: 'none',
          overflowY: 'auto',
          background: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box'
        }}>
          {renderView()}
        </main>
      </div>

      <BottomNav active={view} onNav={navigate} scope={scope} managerMode={managerMode} />
    </div>
  )
}