export const products = [
  { id: 1, name: 'Nước cam tươi', category: 'Nước ép', price: 35000, cost: 12000, unit: 'ly', stock: 120, active: true },
  { id: 2, name: 'Sinh tố bơ', category: 'Sinh tố', price: 45000, cost: 18000, unit: 'ly', stock: 80, active: true },
  { id: 3, name: 'Trà đào', category: 'Trà', price: 30000, cost: 8000, unit: 'ly', stock: 200, active: true },
  { id: 4, name: 'Cà phê sữa đá', category: 'Cà phê', price: 28000, cost: 7000, unit: 'ly', stock: 150, active: true },
  { id: 5, name: 'Nước ép dưa hấu', category: 'Nước ép', price: 32000, cost: 10000, unit: 'ly', stock: 60, active: true },
  { id: 6, name: 'Trà sữa trân châu', category: 'Trà sữa', price: 40000, cost: 14000, unit: 'ly', stock: 90, active: true },
  { id: 7, name: 'Chanh dây', category: 'Nước ép', price: 30000, cost: 9000, unit: 'ly', stock: 40, active: false },
  { id: 8, name: 'Matcha latte', category: 'Đặc biệt', price: 50000, cost: 20000, unit: 'ly', stock: 35, active: true },
];

export const toppings = [
  { id: 1, name: 'Trân châu đen', price: 5000, cost: 1500, active: true },
  { id: 2, name: 'Thạch nha đam', price: 5000, cost: 1200, active: true },
  { id: 3, name: 'Kem cheese', price: 8000, cost: 2500, active: true },
  { id: 4, name: 'Pudding trứng', price: 6000, cost: 2000, active: true },
  { id: 5, name: 'Thạch cà phê', price: 5000, cost: 1500, active: true },
];

export const employees = [
  { id: 1, name: 'Nguyễn Thị Lan', phone: '0901234567', pin: '****', role: 'Nhân viên', status: 'active', startDate: '2024-01-15', wage: 25000, totalShifts: 48, totalHours: 192 },
  { id: 2, name: 'Trần Văn Minh', phone: '0912345678', pin: '****', role: 'Nhân viên', status: 'active', startDate: '2024-03-01', wage: 25000, totalShifts: 36, totalHours: 144 },
  { id: 3, name: 'Lê Thị Hoa', phone: '0923456789', pin: '****', role: 'Nhân viên', status: 'active', startDate: '2023-11-20', wage: 27000, totalShifts: 60, totalHours: 240 },
  { id: 4, name: 'Phạm Quốc Bảo', phone: '0934567890', pin: '****', role: 'Nhân viên', status: 'inactive', startDate: '2024-05-10', wage: 25000, totalShifts: 20, totalHours: 80 },
];

export const shifts = [
  { id: 1, code: '#SH-001', storeId: 2, date: '2025-08-11', employee: 'Nguyễn Thị Lan', start: '07:00', end: '15:02', openingBalance: 500000, cash: 1800000, transfer: 650000, revenue: 2450000, theoreticalCash: 2300000, actualCash: 2290000 as number | null, discrepancy: -10000 as number | null, orders: 68, status: 'closed' as const, explanation: 'Khách thanh toán thiếu 10.000đ, đã báo chủ quán' as string | null },
  { id: 2, code: '#SH-002', storeId: 2, date: '2025-08-11', employee: 'Trần Văn Minh', start: '15:00', end: '22:00', openingBalance: 500000, cash: 1200000, transfer: 620000, revenue: 1820000, theoreticalCash: 1700000, actualCash: null as number | null, discrepancy: null as number | null, orders: 51, status: 'open' as const, explanation: null as string | null },
  { id: 3, code: '#SH-003', storeId: 3, date: '2025-08-11', employee: 'Lê Thị Hoa', start: '07:00', end: '15:05', openingBalance: 500000, cash: 1100000, transfer: 540000, revenue: 1640000, theoreticalCash: 1600000, actualCash: 1620000 as number | null, discrepancy: 20000 as number | null, orders: 44, status: 'closed' as const, explanation: 'Khách trả thừa 20.000đ, chưa liên hệ được để hoàn lại' as string | null },
  { id: 4, code: '#SH-004', storeId: 2, date: '2025-08-10', employee: 'Nguyễn Thị Lan', start: '07:00', end: '15:00', openingBalance: 500000, cash: 2100000, transfer: 1000000, revenue: 3100000, theoreticalCash: 2600000, actualCash: 2600000 as number | null, discrepancy: 0 as number | null, orders: 86, status: 'closed' as const, explanation: null as string | null },
  { id: 5, code: '#SH-005', storeId: 2, date: '2025-08-10', employee: 'Trần Văn Minh', start: '15:00', end: '22:05', openingBalance: 500000, cash: 1500000, transfer: 700000, revenue: 2200000, theoreticalCash: 2000000, actualCash: 1950000 as number | null, discrepancy: -50000 as number | null, orders: 62, status: 'closed' as const, explanation: 'Điều tra đang tiến hành — nghi vấn nhầm mệnh giá tờ 50k' as string | null },
  { id: 6, code: '#SH-006', storeId: 3, date: '2025-08-10', employee: 'Lê Thị Hoa', start: '15:00', end: '21:30', openingBalance: 500000, cash: 980000, transfer: 540000, revenue: 1520000, theoreticalCash: 1480000, actualCash: 1480000 as number | null, discrepancy: 0 as number | null, orders: 41, status: 'closed' as const, explanation: null as string | null },
  { id: 7, code: '#SH-007', storeId: 2, date: '2025-08-09', employee: 'Trần Văn Minh', start: '07:00', end: '15:00', openingBalance: 500000, cash: 1400000, transfer: 550000, revenue: 1950000, theoreticalCash: 1900000, actualCash: 1900000 as number | null, discrepancy: 0 as number | null, orders: 54, status: 'closed' as const, explanation: null as string | null },
];

export const revenueData = [
  { date: '05/08', revenue: 4200000, orders: 118 },
  { date: '06/08', revenue: 3800000, orders: 102 },
  { date: '07/08', revenue: 5100000, orders: 143 },
  { date: '08/08', revenue: 4700000, orders: 132 },
  { date: '09/08', revenue: 3950000, orders: 110 },
  { date: '10/08', revenue: 5300000, orders: 148 },
  { date: '11/08', revenue: 4270000, orders: 119 },
];

export const topProducts = [
  { name: 'Nước cam tươi', sold: 312, revenue: 10920000 },
  { name: 'Cà phê sữa đá', sold: 287, revenue: 8036000 },
  { name: 'Trà đào', sold: 251, revenue: 7530000 },
  { name: 'Sinh tố bơ', sold: 198, revenue: 8910000 },
  { name: 'Trà sữa trân châu', sold: 176, revenue: 7040000 },
];

export const ingredients = [
  { id: 1, name: 'Cam tươi', unit: 'kg', warehouseStock: 150, shopStock: 25, minLevel: 10, cost: 25000, supplier: 'HTX Nông sản Việt' },
  { id: 2, name: 'Bơ', unit: 'kg', warehouseStock: 30, shopStock: 8, minLevel: 5, cost: 60000, supplier: 'Chợ đầu mối' },
  { id: 3, name: 'Đường cát', unit: 'kg', warehouseStock: 80, shopStock: 12, minLevel: 5, cost: 18000, supplier: 'Công ty Biên Hòa' },
  { id: 4, name: 'Trà đào', unit: 'gói', warehouseStock: 45, shopStock: 10, minLevel: 5, cost: 85000, supplier: 'Kamereo' },
  { id: 5, name: 'Cà phê rang xay', unit: 'kg', warehouseStock: 12, shopStock: 3, minLevel: 3, cost: 180000, supplier: 'Cà phê Trung Nguyên' },
  { id: 6, name: 'Sữa đặc', unit: 'lon', warehouseStock: 60, shopStock: 15, minLevel: 10, cost: 22000, supplier: 'Vinamilk' },
  { id: 7, name: 'Trân châu đen', unit: 'kg', warehouseStock: 8, shopStock: 2, minLevel: 3, cost: 55000, supplier: 'Kamereo' },
  { id: 8, name: 'Matcha bột', unit: 'kg', warehouseStock: 4, shopStock: 1, minLevel: 2, cost: 450000, supplier: 'Nhật Bản Import' },
];

export const suppliers = [
  { id: 1, name: 'HTX Nông sản Việt', contact: '0281234567', address: 'Đà Lạt, Lâm Đồng', items: 3, lastOrder: '2025-08-08', status: 'active' },
  { id: 2, name: 'Kamereo', contact: '02899001122', address: 'TP. Hồ Chí Minh', items: 5, lastOrder: '2025-08-06', status: 'active' },
  { id: 3, name: 'Công ty Biên Hòa', contact: '02512234567', address: 'Đồng Nai', items: 2, lastOrder: '2025-07-30', status: 'active' },
  { id: 4, name: 'Nhật Bản Import', contact: '02838889900', address: 'Quận 1, TP.HCM', items: 1, lastOrder: '2025-08-01', status: 'active' },
];

export const promotions = [
  { id: 1, name: 'Happy Hour 14-16h', type: 'Giảm %', value: 15, condition: 'Tất cả sản phẩm', start: '2025-08-01', end: '2025-08-31', active: true },
  { id: 2, name: 'Mua 2 tặng 1 trân châu', type: 'Topping miễn phí', value: 0, condition: 'Mua 2 ly bất kỳ', start: '2025-08-01', end: '2025-08-15', active: true },
  { id: 3, name: 'Giảm 5k sinh tố bơ', type: 'Giảm tiền', value: 5000, condition: 'Riêng sinh tố bơ', start: '2025-07-20', end: '2025-08-10', active: false },
];

export const customers = [
  { id: 1, name: 'Nguyễn Văn An', phone: '0901112233', orders: 24, totalSpent: 820000, lastVisit: '2025-08-10', type: 'VIP' },
  { id: 2, name: 'Trần Thị Bình', phone: '0912223344', orders: 15, totalSpent: 540000, lastVisit: '2025-08-09', type: 'Regular' },
  { id: 3, name: 'Lê Văn Cường', phone: '0923334455', orders: 8, totalSpent: 280000, lastVisit: '2025-08-07', type: 'Regular' },
  { id: 4, name: 'Phạm Thị Dung', phone: '0934445566', orders: 42, totalSpent: 1560000, lastVisit: '2025-08-11', type: 'VIP' },
  { id: 5, name: 'Hoàng Văn Em', phone: '0945556677', orders: 3, totalSpent: 95000, lastVisit: '2025-08-03', type: 'New' },
];

export const lossReports = [
  { id: 1, date: '2025-08-11', shift: 'Ca sáng', employee: 'Nguyễn Thị Lan', item: 'Cam tươi', qty: 0.5, unit: 'kg', reason: 'Rơi vỡ', value: 12500 },
  { id: 2, date: '2025-08-10', shift: 'Ca chiều', employee: 'Nguyễn Thị Lan', item: 'Ly nhựa', qty: 5, unit: 'cái', reason: 'Đổ vỡ', value: 2500 },
  { id: 3, date: '2025-08-09', shift: 'Ca sáng', employee: 'Trần Văn Minh', item: 'Sinh tố bơ', qty: 1, unit: 'ly', reason: 'Pha sai công thức', value: 45000 },
  { id: 4, date: '2025-08-08', shift: 'Ca sáng', employee: 'Lê Thị Hoa', item: 'Đường cát', qty: 0.3, unit: 'kg', reason: 'Đổ', value: 5400 },
];

export const alerts = [
  { type: 'warning', message: 'Trân châu đen sắp hết (kho quán còn 2kg, dưới mức tối thiểu 3kg)', time: '14:32' },
  { type: 'danger', message: 'Phát hiện nhập sai mã PIN 3 lần liên tiếp lúc 13:45 – NV Trần Văn Minh', time: '13:45' },
  { type: 'warning', message: 'Hao hụt nguyên liệu ca sáng vượt ngưỡng 5% – Cần kiểm tra', time: '12:10' },
  { type: 'info', message: 'Khuyến mãi "Happy Hour" kết thúc trong 2 ngày', time: '08:00' },
];

export const schedule = [
  { employee: 'Nguyễn Thị Lan', mon: 'Ca sáng', tue: 'Ca sáng', wed: '-', thu: 'Ca sáng', fri: 'Ca chiều', sat: 'Ca sáng', sun: '-' },
  { employee: 'Trần Văn Minh', mon: 'Ca chiều', tue: '-', wed: 'Ca sáng', thu: 'Ca chiều', fri: 'Ca sáng', sat: '-', sun: 'Ca sáng' },
  { employee: 'Lê Thị Hoa', mon: '-', tue: 'Ca chiều', wed: 'Ca chiều', thu: '-', fri: 'Ca sáng', sat: 'Ca chiều', sun: 'Ca chiều' },
];

export type StoreType = 'warehouse' | 'retail'
export type StoreStatus = 'active' | 'closed'

export type Store = {
  id: number
  code: string
  name: string
  type: StoreType
  address: string
  phone: string
  status: StoreStatus
  openTime: string
  closeTime: string
  staffCount: number
  todayRevenue: number
  lowStockAlerts: number
  initialCash: number
  priceTable: 'standard' | 'area'
  staff: string[]
  minStockOverrides: { ingredient: string; min: number }[]
}

export const stores: Store[] = [
  {
    id: 1, code: 'KHO-01', name: 'Kho Tổng Trung Tâm', type: 'warehouse',
    address: '45 Nguyễn Thị Minh Khai, Quận 3, TP.HCM', phone: '028 3812 3456',
    status: 'active', openTime: '06:00', closeTime: '22:00',
    staffCount: 2, todayRevenue: 0, lowStockAlerts: 0, initialCash: 0,
    priceTable: 'standard',
    staff: [],
    minStockOverrides: [],
  },
  {
    id: 2, code: 'CN-01', name: 'Nước Ngon – Cơ sở 1', type: 'retail',
    address: '12 Lê Lợi, Quận 1, TP.HCM', phone: '028 3823 4567',
    status: 'active', openTime: '07:00', closeTime: '22:00',
    staffCount: 3, todayRevenue: 4270000, lowStockAlerts: 2, initialCash: 500000,
    priceTable: 'standard',
    staff: ['Nguyễn Thị Lan', 'Trần Văn Minh'],
    minStockOverrides: [
      { ingredient: 'Cam tươi', min: 8 },
      { ingredient: 'Trân châu đen', min: 1.5 },
    ],
  },
  {
    id: 3, code: 'CN-02', name: 'Nước Ngon – Cơ sở 2', type: 'retail',
    address: '88 Hoàng Văn Thụ, Phú Nhuận, TP.HCM', phone: '028 3911 5678',
    status: 'active', openTime: '07:00', closeTime: '21:30',
    staffCount: 2, todayRevenue: 1850000, lowStockAlerts: 1, initialCash: 500000,
    priceTable: 'area',
    staff: ['Lê Thị Hoa'],
    minStockOverrides: [
      { ingredient: 'Cà phê rang xay', min: 2 },
    ],
  },
  {
    id: 4, code: 'CN-03', name: 'Nước Ngon – Cơ sở 3', type: 'retail',
    address: '200 Đinh Tiên Hoàng, Bình Thạnh, TP.HCM', phone: '028 3566 7890',
    status: 'closed', openTime: '07:00', closeTime: '22:00',
    staffCount: 0, todayRevenue: 0, lowStockAlerts: 0, initialCash: 500000,
    priceTable: 'standard',
    staff: [],
    minStockOverrides: [],
  },
]

// Per-store product price overrides (used for stores with priceTable: 'area')
export const storePrices: { storeId: number; productId: number; price: number }[] = [
  { storeId: 3, productId: 1, price: 38000 },
  { storeId: 3, productId: 3, price: 33000 },
  { storeId: 3, productId: 4, price: 30000 },
  { storeId: 3, productId: 6, price: 43000 },
  { storeId: 3, productId: 8, price: 55000 },
]

// Per-store shop inventory (ingredient stock at each retail location)
export const shopInventory: { storeId: number; ingredientId: number; stock: number }[] = [
  // CN-01 (storeId 2)
  { storeId: 2, ingredientId: 1, stock: 25 },
  { storeId: 2, ingredientId: 2, stock: 8 },
  { storeId: 2, ingredientId: 3, stock: 12 },
  { storeId: 2, ingredientId: 4, stock: 10 },
  { storeId: 2, ingredientId: 5, stock: 3 },
  { storeId: 2, ingredientId: 6, stock: 15 },
  { storeId: 2, ingredientId: 7, stock: 2 },
  { storeId: 2, ingredientId: 8, stock: 1 },
  // CN-02 (storeId 3)
  { storeId: 3, ingredientId: 1, stock: 12 },
  { storeId: 3, ingredientId: 2, stock: 4 },
  { storeId: 3, ingredientId: 3, stock: 6 },
  { storeId: 3, ingredientId: 4, stock: 5 },
  { storeId: 3, ingredientId: 5, stock: 2 },
  { storeId: 3, ingredientId: 6, stock: 8 },
  { storeId: 3, ingredientId: 7, stock: 1 },
  { storeId: 3, ingredientId: 8, stock: 0.5 },
]

export const posProducts = [
  { id: 1, name: 'Nước cam tươi', category: 'Nước ép', price: 35000, sizes: ['S','M','L'], sizePrices: [35000,42000,50000], emoji: '🍊', color: '#fed7aa', stock: 120 },
  { id: 2, name: 'Sinh tố bơ', category: 'Sinh tố', price: 45000, sizes: ['M','L'], sizePrices: [45000,55000], emoji: '🥑', color: '#d9f99d', stock: 80 },
  { id: 3, name: 'Trà đào', category: 'Trà', price: 30000, sizes: ['S','M','L'], sizePrices: [30000,36000,42000], emoji: '🍑', color: '#fde68a', stock: 200 },
  { id: 4, name: 'Cà phê sữa đá', category: 'Cà phê', price: 28000, sizes: ['S','M'], sizePrices: [28000,35000], emoji: '☕', color: '#d6b99a', stock: 150 },
  { id: 5, name: 'Nước ép dưa hấu', category: 'Nước ép', price: 32000, sizes: ['S','M','L'], sizePrices: [32000,38000,45000], emoji: '🍉', color: '#fca5a5', stock: 60 },
  { id: 6, name: 'Trà sữa trân châu', category: 'Trà sữa', price: 40000, sizes: ['M','L'], sizePrices: [40000,50000], emoji: '🧋', color: '#e9d5ff', stock: 90 },
  { id: 7, name: 'Matcha latte', category: 'Đặc biệt', price: 50000, sizes: ['M','L'], sizePrices: [50000,60000], emoji: '🍵', color: '#bbf7d0', stock: 35 },
  { id: 8, name: 'Nước chanh muối', category: 'Nước ép', price: 25000, sizes: ['S','M'], sizePrices: [25000,30000], emoji: '🍋', color: '#fef08a', stock: 70 },
  { id: 9, name: 'Trà lài', category: 'Trà', price: 28000, sizes: ['S','M','L'], sizePrices: [28000,34000,40000], emoji: '🌸', color: '#fbcfe8', stock: 100 },
  { id: 10, name: 'Đậu đỏ đá', category: 'Đặc biệt', price: 32000, sizes: ['M'], sizePrices: [32000], emoji: '🫘', color: '#fda4af', stock: 45 },
  { id: 11, name: 'Sương sáo dừa', category: 'Đặc biệt', price: 30000, sizes: ['M','L'], sizePrices: [30000,36000], emoji: '🥥', color: '#e0f2fe', stock: 55 },
  { id: 12, name: 'Cà phê đen đá', category: 'Cà phê', price: 22000, sizes: ['S','M'], sizePrices: [22000,28000], emoji: '🖤', color: '#d1d5db', stock: 180 },
]
