export type PosDrink = {
  id: number
  name: string
  price: number
  category: string
  img: string
}

export type PosMember = {
  phone: string
  name: string
  rank: 'Đồng' | 'Bạc' | 'Vàng' | 'Kim Cương'
  discountPercent: number
  points: number
}

export type SemiProductStatus = 'pending' | 'cooking' | 'done' | 'expired'

export type SemiProductBatch = {
  id: number
  name: string
  qty: number
  unit: string
  startTime: string
  duration: number
  shelfLife?: number
  status: SemiProductStatus
  note: string
}

export type DisposalType = 'product' | 'ingredient' | 'semiFinished'

export type DisposalRecord = {
  id: number
  type: DisposalType
  name: string
  qty: number
  unit: string
  reason: string
  note: string
  createdAt: string
  staff: string
}

export type PosInventoryItem = {
  id: number
  name: string
  unit: string
  qty: number
  price: number
  updatedAt: string
  category: string
}

export type PosInvoice = {
  id: string
  time: string
  cashier: string
  total: number
  payment: 'cash' | 'transfer'
  status: 'paid' | 'cancelled'
  items: Array<{
    id: number
    name: string
    qty: number
    price: number
    size: string
    toppings: string[]
  }>
}

const drinkImages = [
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1567306226416-28f0efdc88ce?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1499638673689-79a0b5115d87?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1534353473418-4cfa6c56fd38?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1582653291997-079a1c04e5a1?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1600271886742-f049cd451bba?w=200&h=200&fit=crop&auto=format',
  'https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=200&h=200&fit=crop&auto=format',
]

export const posDrinks: PosDrink[] = [
  { id: 1, name: 'Trà Sữa Trân Châu', price: 35000, category: 'Trà sữa', img: drinkImages[0] },
  { id: 2, name: 'Trà Sữa Matcha', price: 38000, category: 'Trà sữa', img: drinkImages[1] },
  { id: 3, name: 'Trà Đào Cam Sả', price: 32000, category: 'Trà trái cây', img: drinkImages[2] },
  { id: 4, name: 'Cà Phê Sữa Đá', price: 29000, category: 'Cà phê', img: drinkImages[3] },
  { id: 5, name: 'Đá Xay Dâu Tây', price: 42000, category: 'Đá xay', img: drinkImages[4] },
  { id: 6, name: 'Nước Ép Dưa Hấu', price: 28000, category: 'Nước ép', img: drinkImages[5] },
  { id: 7, name: 'Trà Sữa Khoai Môn', price: 36000, category: 'Trà sữa', img: drinkImages[6] },
  { id: 8, name: 'Cà Phê Đen', price: 22000, category: 'Cà phê', img: drinkImages[7] },
  { id: 9, name: 'Trà Chanh Leo', price: 30000, category: 'Trà trái cây', img: drinkImages[8] },
  { id: 10, name: 'Đá Xay Oreo', price: 45000, category: 'Đá xay', img: drinkImages[9] },
  { id: 11, name: 'Nước Ép Cam', price: 26000, category: 'Nước ép', img: drinkImages[10] },
  { id: 12, name: 'Trà Sữa Dâu', price: 37000, category: 'Trà sữa', img: drinkImages[11] },
]

export const posToppings = [
  { name: 'Trân châu đen', price: 5000 },
  { name: 'Trân châu trắng', price: 5000 },
  { name: 'Thạch củ năng', price: 7000 },
  { name: 'Pudding trứng', price: 7000 },
  { name: 'Kem Cheese', price: 10000 },
]

export const posMembers: PosMember[] = [
  { phone: '0901234567', name: 'Nguyễn Văn A', rank: 'Bạc', discountPercent: 5, points: 150 },
  { phone: '0987654321', name: 'Trần Thị B', rank: 'Vàng', discountPercent: 10, points: 420 },
  { phone: '0912345678', name: 'Lê Văn C', rank: 'Kim Cương', discountPercent: 15, points: 980 },
]

export const posPromoCodes: Record<string, { type: 'percent' | 'fixed'; value: number; label: string }> = {
  KHUYENMAI10: { type: 'percent', value: 10, label: 'Giảm 10% đơn hàng' },
  GIAM20K: { type: 'fixed', value: 20000, label: 'Giảm 20.000đ trực tiếp' },
  SUMMER30: { type: 'percent', value: 30, label: 'Ưu đãi hè giảm 30%' },
}

export const posInventoryItems: PosInventoryItem[] = [
  { id: 1, name: 'Trân châu đen', unit: 'kg', qty: 12.5, price: 45000, updatedAt: '2024-01-15', category: 'Topping' },
  { id: 2, name: 'Bột trà xanh Matcha', unit: 'hộp', qty: 8, price: 180000, updatedAt: '2024-01-14', category: 'Nguyên liệu' },
  { id: 3, name: 'Sữa tươi không đường', unit: 'lít', qty: 42, price: 28000, updatedAt: '2024-01-15', category: 'Nguyên liệu' },
  { id: 4, name: 'Đường cát trắng', unit: 'kg', qty: 25, price: 18000, updatedAt: '2024-01-13', category: 'Nguyên liệu' },
  { id: 5, name: 'Thạch dừa', unit: 'kg', qty: 6, price: 32000, updatedAt: '2024-01-14', category: 'Topping' },
  { id: 6, name: 'Trà ô long', unit: 'kg', qty: 3.2, price: 220000, updatedAt: '2024-01-12', category: 'Nguyên liệu' },
  { id: 7, name: 'Kem phô mai', unit: 'hộp', qty: 15, price: 95000, updatedAt: '2024-01-15', category: 'Topping' },
  { id: 8, name: 'Cốc nhựa 700ml', unit: 'cái', qty: 500, price: 1200, updatedAt: '2024-01-11', category: 'Bao bì' },
]

export const semiProductOptions = [
  'Trân châu đen',
  'Trân châu trắng',
  'Thạch dừa',
  'Kem phô mai',
  'Pudding trứng',
  'Sốt caramel',
  'Xi rô đào',
  'Nước cốt dừa',
]

export const semiProductBatches: SemiProductBatch[] = [
  { id: 1, name: 'Trân châu đen', qty: 5, unit: 'kg', startTime: new Date(Date.now() - 18 * 60000).toISOString(), duration: 25, shelfLife: 240, status: 'cooking', note: 'Mẻ sáng' },
  { id: 2, name: 'Kem phô mai', qty: 3, unit: 'hộp', startTime: new Date(Date.now() - 90 * 60000).toISOString(), duration: 15, shelfLife: 240, status: 'done', note: '' },
  { id: 3, name: 'Thạch dừa', qty: 2, unit: 'kg', startTime: new Date(Date.now() + 10 * 60000).toISOString(), duration: 20, shelfLife: 240, status: 'pending', note: 'Chờ nguyên liệu' },
]

export const disposalOptions = {
  reasons: ['Hết hạn sử dụng', 'Đổ vỡ / rơi vãi', 'Lỗi pha chế', 'Không đạt chất lượng', 'Hư hỏng do bảo quản', 'Khác'],
  products: ['Trà Sữa Trân Châu', 'Trà Sữa Matcha', 'Trà Đào Cam Sả', 'Cà Phê Sữa Đá', 'Đá Xay Dâu Tây'],
  ingredients: ['Sữa tươi', 'Đường cát', 'Thạch dừa', 'Trà ô long', 'Bột trà xanh Matcha'],
  semiProducts: ['Trân châu đen (nấu)', 'Trân châu trắng (nấu)', 'Kem phô mai', 'Pudding trứng', 'Sốt caramel'],
}

export const disposalRecords: DisposalRecord[] = [
  { id: 1, type: 'semiFinished', name: 'Trân châu đen (nấu)', qty: 0.5, unit: 'kg', reason: 'Hết hạn sử dụng', note: 'Hết hạn ngày 15/1', createdAt: '2024-01-15 08:30', staff: 'Minh Anh' },
  { id: 2, type: 'product', name: 'Trà Sữa Matcha', qty: 2, unit: 'ly', reason: 'Lỗi pha chế', note: 'Sai tỉ lệ đường', createdAt: '2024-01-15 10:15', staff: 'Tuấn Khải' },
  { id: 3, type: 'ingredient', name: 'Sữa tươi', qty: 1.5, unit: 'lít', reason: 'Đổ vỡ / rơi vãi', note: '', createdAt: '2024-01-14 14:00', staff: 'Minh Anh' },
  { id: 4, type: 'product', name: 'Cà Phê Sữa Đá', qty: 1, unit: 'ly', reason: 'Không đạt chất lượng', note: 'Khách trả lại', createdAt: '2024-01-13 16:45', staff: 'Lan Phương' },
]

export const posHourlyRevenue = [
  { hour: '07:00', revenue: 285000, orders: 9 },
  { hour: '08:00', revenue: 520000, orders: 17 },
  { hour: '09:00', revenue: 410000, orders: 13 },
  { hour: '10:00', revenue: 680000, orders: 22 },
  { hour: '11:00', revenue: 840000, orders: 28 },
  { hour: '12:00', revenue: 1250000, orders: 41 },
  { hour: '13:00', revenue: 960000, orders: 32 },
  { hour: '14:00', revenue: 720000, orders: 24 },
  { hour: '15:00', revenue: 580000, orders: 19 },
  { hour: '16:00', revenue: 890000, orders: 29 },
  { hour: '17:00', revenue: 1100000, orders: 36 },
  { hour: '18:00', revenue: 1380000, orders: 45 },
  { hour: '19:00', revenue: 1050000, orders: 34 },
  { hour: '20:00', revenue: 620000, orders: 20 },
]

export const posDailyRevenue = Array.from({ length: 15 }, (_, index) => ({
  day: index + 1,
  revenue: 3000000 + (index + 1) * 125000,
  orders: 80 + (index + 1) * 3,
}))

export const posMonthlyRevenue = [
  { month: 'T1', revenue: 82500000, orders: 2650 },
  { month: 'T2', revenue: 74200000, orders: 2380 },
  { month: 'T3', revenue: 91000000, orders: 2920 },
  { month: 'T4', revenue: 88500000, orders: 2840 },
  { month: 'T5', revenue: 96200000, orders: 3090 },
  { month: 'T6', revenue: 103000000, orders: 3310 },
  { month: 'T7', revenue: 112000000, orders: 3600 },
  { month: 'T8', revenue: 108000000, orders: 3470 },
  { month: 'T9', revenue: 95500000, orders: 3070 },
  { month: 'T10', revenue: 87000000, orders: 2800 },
  { month: 'T11', revenue: 79500000, orders: 2560 },
  { month: 'T12', revenue: 118000000, orders: 3800 },
]

export const currentShiftSummary = {
  openingBalance: 500000,
  revenue: 1135000,
  cash: 780000,
  transfer: 355000,
  orders: 37,
}

export const managerPins = {
  pos: '1234',
  revenue: '9999',
}

export const posLoginUsers = [
  { id: 1, code: 'EMP-0001', name: 'Minh Anh', phone: '0901234567', pin: '1234', role: 'CASHIER', status: 'active' },
  { id: 2, code: 'EMP-0002', name: 'Tuấn Khải', phone: '0912345678', pin: '234567', role: 'BARISTA', status: 'active' },
]

export const membershipTiers = [
  { id: 1, code: 'BRONZE', name: 'Đồng', minPoints: 0, discountPercent: 0 },
  { id: 2, code: 'SILVER', name: 'Bạc', minPoints: 100, discountPercent: 5 },
  { id: 3, code: 'GOLD', name: 'Vàng', minPoints: 400, discountPercent: 10 },
  { id: 4, code: 'DIAMOND', name: 'Kim Cương', minPoints: 900, discountPercent: 15 },
]

export const roles = [
  { id: 1, code: 'ADMIN', name: 'Quản trị viên' },
  { id: 2, code: 'MANAGER', name: 'Quản lý' },
  { id: 3, code: 'CASHIER', name: 'Thu ngân' },
  { id: 4, code: 'BARISTA', name: 'Pha chế' },
]
