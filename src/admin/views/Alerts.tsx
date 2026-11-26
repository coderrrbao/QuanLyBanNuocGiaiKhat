import { useState } from 'react'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export type AlertSeverity = 'critical' | 'warning' | 'info'
export type AlertCategory = 'fraud' | 'inventory' | 'operation'

export type SystemAlert = {
  id: string
  title: string
  message: string
  category: AlertCategory
  severity: AlertSeverity
  scopeType: 'warehouse' | 'store'
  branchId: number | null // null = Kho tổng
  branchName: string
  timestamp: string
  isResolved: boolean
  details?: {
    cashDiff?: number
    staffName?: string
    itemName?: string
    remainingQty?: number
    unit?: string
    expiryDate?: string
    wasteValue?: number
    drawerOpenDuration?: string
  }
}

const initialAlerts: SystemAlert[] = [
  // 1. Nhóm Gian lận & Két tiền (POS Cash & Fraud)
  {
    id: 'ALT-101',
    title: 'Mở két tiền bất thường (No-Sale Drawer Open)',
    message: 'Ngăn kéo đựng tiền mở ra lúc 15:42 nhưng không phát sinh đơn hàng tiền mặt trong hơn 4 phút.',
    category: 'fraud',
    severity: 'critical',
    scopeType: 'store',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    timestamp: '15:46',
    isResolved: false,
    details: {
      staffName: 'Lê Hoàng Nam (Thu ngân)',
      drawerOpenDuration: '4 phút 15 giây',
    },
  },
  {
    id: 'ALT-102',
    title: 'Lệch két chốt ca ca sáng vượt hạn mức',
    message: 'Ca làm việc chốt két bị thiếu hụt tiền mặt so với doanh thu tiền mặt của các đơn đã thanh toán.',
    category: 'fraud',
    severity: 'critical',
    scopeType: 'store',
    branchId: 3,
    branchName: 'Cơ sở 2 – P.Nhuận',
    timestamp: '14:30',
    isResolved: false,
    details: {
      staffName: 'Trần Văn Minh',
      cashDiff: -50000,
    },
  },
  {
    id: 'ALT-103',
    title: 'Hóa đơn bị hủy sau khi in tạm tính',
    message: 'Đơn hàng đã xuất bill cho khách nhưng thu ngân bấm hủy đơn với lý do "Khách đổi ý".',
    category: 'fraud',
    severity: 'warning',
    scopeType: 'store',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    timestamp: '11:20',
    isResolved: false,
    details: {
      staffName: 'Lê Hoàng Nam',
      wasteValue: 85000,
    },
  },

  // 2. Nhóm Tồn kho: Chạm đáy (có nút nhập), Cận date (báo bth), Hết hạn (báo hủy)
  {
    id: 'ALT-201',
    title: 'Nguyên liệu chạm đáy an toàn',
    message: 'Lượng tồn thực tế đã giảm xuống dưới mức tối thiểu cấu hình, cần bổ sung ngay để tránh gián đoạn pha chế.',
    category: 'inventory',
    severity: 'warning',
    scopeType: 'store',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    timestamp: '10:15',
    isResolved: false,
    details: {
      itemName: 'Sữa đặc Ngôi Sao Phương Nam',
      remainingQty: 3,
      unit: 'Hộp',
    },
  },
  {
    id: 'ALT-202',
    title: 'Hàng sắp hết tại Kho Tổng',
    message: 'Tồn kho trung tâm chạm ngưỡng dự phòng chuỗi, cần gửi đơn đặt hàng tới Nhà cung cấp.',
    category: 'inventory',
    severity: 'warning',
    scopeType: 'warehouse',
    branchId: 1,
    branchName: 'Kho Tổng Trung Tâm',
    timestamp: '09:00',
    isResolved: false,
    details: {
      itemName: 'Trà Oolong Lộc Phát',
      remainingQty: 5,
      unit: 'Kg',
    },
  },
  {
    id: 'ALT-203',
    title: 'Lô hàng gần hết hạn sử dụng (Cận date)',
    message: 'Lô nguyên liệu còn 3 ngày nữa sẽ đến ngày hết hạn. Cần ưu tiên xuất sử dụng trước theo nguyên tắc FIFO.',
    category: 'inventory',
    severity: 'info',
    scopeType: 'store',
    branchId: 3,
    branchName: 'Cơ sở 2 – P.Nhuận',
    timestamp: '08:30',
    isResolved: false,
    details: {
      itemName: 'Syrup Đào Monin',
      remainingQty: 2,
      unit: 'Chai',
      expiryDate: '10/09/2026',
    },
  },
  {
    id: 'ALT-204',
    title: 'Lô nguyên liệu ĐÃ HẾT HẠN sử dụng',
    message: 'Đã quá hạn sử dụng an toàn thực phẩm. Yêu cầu khóa mã vạch xuất bán và thực hiện lập biên bản tiêu hủy.',
    category: 'inventory',
    severity: 'critical',
    scopeType: 'warehouse',
    branchId: 1,
    branchName: 'Kho Tổng Trung Tâm',
    timestamp: '07:45',
    isResolved: false,
    details: {
      itemName: 'Bột Sữa Béo Indo',
      remainingQty: 4,
      unit: 'Túi 1kg',
      expiryDate: '05/09/2026',
    },
  },

  // 3. Nhóm Vận hành ca & Thiệt hại
  {
    id: 'ALT-301',
    title: 'Báo cáo hao hụt / Đổ vỡ giá trị cao chờ duyệt',
    message: 'Nhân viên bar báo hỏng 1 bình ủ trà sen vàng do sơ suất làm rơi vỡ, thiệt hại vượt định mức ca.',
    category: 'operation',
    severity: 'warning',
    scopeType: 'store',
    branchId: 2,
    branchName: 'Cơ sở 1 – Q.1',
    timestamp: '16:05',
    isResolved: false,
    details: {
      staffName: 'Phạm Minh Tuấn (Barista)',
      wasteValue: 125000,
    },
  },
]

export default function Alerts({ onNav }: { onNav?: (view: string) => void }) {
  const [alertList, setAlertList] = useState<SystemAlert[]>(initialAlerts)
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [filterSeverity, setFilterSeverity] = useState<string>('all')
  const [filterScope, setFilterScope] = useState<string>('all')
  const [showResolved, setShowResolved] = useState<boolean>(false)

  const handleResolve = (id: string) => {
    setAlertList(prev => prev.map(a => a.id === id ? { ...a, isResolved: true } : a))
  }

  const filtered = alertList.filter(a => {
    if (!showResolved && a.isResolved) return false
    if (showResolved && !a.isResolved) return false
    if (filterCategory !== 'all' && a.category !== filterCategory) return false
    if (filterSeverity !== 'all' && a.severity !== filterSeverity) return false
    if (filterScope === 'warehouse' && a.scopeType !== 'warehouse') return false
    if (filterScope === 'store' && a.scopeType !== 'store') return false
    return true
  })

  const unresolvedCritical = alertList.filter(a => !a.isResolved && a.severity === 'critical').length
  const unresolvedWarning = alertList.filter(a => !a.isResolved && a.severity === 'warning').length
  const unresolvedInfo = alertList.filter(a => !a.isResolved && a.severity === 'info').length

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937', maxWidth: 1200 }}>
      
      {/* 1. Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 24 }}>🚨</span>
            <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>
              Trung tâm Cảnh báo & Rủi ro Vận hành
            </h1>
          </div>
          <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
            Phát hiện gian lận két tiền, giám sát hàng cận date / hết hạn và kiểm soát hao hụt chuỗi
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => setShowResolved(prev => !prev)}
            style={{
              padding: '7px 14px',
              fontSize: 12.5,
              fontWeight: 500,
              background: showResolved ? '#f3f4f6' : '#fff',
              color: '#374151',
              border: '1px solid #d1d5db',
              borderRadius: 6,
              cursor: 'pointer',
            }}
          >
            {showResolved ? '← Xem cảnh báo chưa xử lý' : 'Đã xử lý xong'}
          </button>
        </div>
      </div>

      {/* 2. Thẻ KPI Đếm số lượng rủi ro */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
        <div style={{ background: '#fff5f5', border: '1px solid #fca5a5', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#dc2626', textTransform: 'uppercase' }}>Nghiêm trọng / Gian lận</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b91c1c', margin: '4px 0 2px' }}>{unresolvedCritical} vụ việc</div>
          <div style={{ fontSize: 11.5, color: '#7f1d1d' }}>Mở két bất thường, lệch tiền, hết hạn</div>
        </div>

        <div style={{ background: '#fffdf0', border: '1px solid #fde68a', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#d97706', textTransform: 'uppercase' }}>Cần xử lý bổ sung</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#b45309', margin: '4px 0 2px' }}>{unresolvedWarning} cảnh báo</div>
          <div style={{ fontSize: 11.5, color: '#78350f' }}>Chạm đáy tồn kho, hủy bill, hỏng hàng</div>
        </div>

        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '12px 16px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#0284c7', textTransform: 'uppercase' }}>Theo dõi định kỳ</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#0369a1', margin: '4px 0 2px' }}>{unresolvedInfo} thông báo</div>
          <div style={{ fontSize: 11.5, color: '#0c4a6e' }}>Lô hàng cận date (ưu tiên xuất trước)</div>
        </div>
      </div>

      {/* 3. Thanh Bộ lọc phân loại */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Nhóm nghiệp vụ:</label>
          <select
            value={filterCategory}
            onChange={e => setFilterCategory(e.target.value)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả nhóm</option>
            <option value="fraud">Quầy POS & Tiền két</option>
            <option value="inventory">Tồn kho & Hạn dùng</option>
            <option value="operation">Hao hụt & Vận hành</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Vị trí phát sinh:</label>
          <select
            value={filterScope}
            onChange={e => setFilterScope(e.target.value)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Toàn bộ (Kho tổng & Các quán)</option>
            <option value="warehouse">Chỉ Kho Tổng Trung Tâm</option>
            <option value="store">Chỉ Cửa hàng chi nhánh</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Mức độ rủi ro:</label>
          <select
            value={filterSeverity}
            onChange={e => setFilterSeverity(e.target.value)}
            style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả mức độ</option>
            <option value="critical">🔴 Nghiêm trọng</option>
            <option value="warning">🟡 Cảnh báo</option>
            <option value="info">🔵 Thông thường</option>
          </select>
        </div>

        <div style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>
          Đang hiển thị <strong>{filtered.length}</strong> cảnh báo
        </div>
      </div>

      {/* 4. Danh sách Thẻ Cảnh báo chi tiết */}
      <div style={{ display: 'grid', gap: 12 }}>
        {filtered.length === 0 ? (
          <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 36, textAlign: 'center', color: '#9ca3af' }}>
            🎉 Không có cảnh báo nào cần xử lý trong mục này.
          </div>
        ) : (
          filtered.map(alert => {
            const isCrit = alert.severity === 'critical'
            const isWarn = alert.severity === 'warning'
            
            const cardBg = isCrit ? '#fffafb' : isWarn ? '#fffdf7' : '#f8fbff'
            const borderColor = isCrit ? '#fecaca' : isWarn ? '#fed7aa' : '#bae6fd'
            const tagBg = isCrit ? '#fee2e2' : isWarn ? '#ffedd5' : '#e0f2fe'
            const tagColor = isCrit ? '#991b1b' : isWarn ? '#9a3412' : '#075985'

            return (
              <div
                key={alert.id}
                style={{
                  background: cardBg,
                  border: `1.5px solid ${borderColor}`,
                  borderRadius: 10,
                  padding: '16px 20px',
                  display: 'flex',
                  gap: 16,
                  alignItems: 'flex-start',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                }}
              >
                {/* Icon mức độ */}
                <div style={{
                  width: 38,
                  height: 38,
                  borderRadius: 8,
                  background: tagBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  flexShrink: 0
                }}>
                  {isCrit ? '🚨' : isWarn ? '⚠️' : 'ℹ️'}
                </div>

                {/* Nội dung chính */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 4,
                      background: alert.scopeType === 'warehouse' ? '#eff6ff' : '#fef3c7',
                      color: alert.scopeType === 'warehouse' ? '#1d4ed8' : '#92400e',
                      border: alert.scopeType === 'warehouse' ? '1px solid #bfdbfe' : '1px solid #fde68a',
                    }}>
                      {alert.scopeType === 'warehouse' ? '📦 ' : '🏬 '}
                      {alert.branchName}
                    </span>

                    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 6px', borderRadius: 4, background: tagBg, color: tagColor }}>
                      {isCrit ? 'NGHIÊM TRỌNG' : isWarn ? 'CẢNH BÁO' : 'THEO DÕI'}
                    </span>

                    <span style={{ fontSize: 11, color: '#9ca3af', fontFamily: 'monospace' }}>
                      {alert.id} · {alert.timestamp} hôm nay
                    </span>
                  </div>

                  <div style={{ fontSize: 14.5, fontWeight: 700, color: '#111827', marginBottom: 3 }}>
                    {alert.title}
                  </div>
                  <div style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.4, marginBottom: 8 }}>
                    {alert.message}
                  </div>

                  {alert.details && (
                    <div style={{
                      background: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: 6,
                      padding: '8px 12px',
                      fontSize: 12,
                      display: 'inline-flex',
                      gap: 16,
                      flexWrap: 'wrap',
                      color: '#374151'
                    }}>
                      {alert.details.staffName && (
                        <div>Nhân sự: <strong>{alert.details.staffName}</strong></div>
                      )}
                      {alert.details.drawerOpenDuration && (
                        <div>Thời gian mở két: <strong style={{ color: '#dc2626' }}>{alert.details.drawerOpenDuration}</strong></div>
                      )}
                      {alert.details.cashDiff !== undefined && (
                        <div>Chênh lệch: <strong style={{ color: '#dc2626' }}>{fmt(alert.details.cashDiff)}</strong></div>
                      )}
                      {alert.details.itemName && (
                        <div>Mặt hàng: <strong>{alert.details.itemName}</strong></div>
                      )}
                      {alert.details.remainingQty !== undefined && (
                        <div>Tồn hiện tại: <strong style={{ color: isCrit ? '#dc2626' : '#d97706' }}>{alert.details.remainingQty} {alert.details.unit}</strong></div>
                      )}
                      {alert.details.expiryDate && (
                        <div>Hạn dùng: <strong style={{ color: isCrit ? '#dc2626' : '#0284c7' }}>{alert.details.expiryDate}</strong></div>
                      )}
                      {alert.details.wasteValue && (
                        <div>Thiệt hại: <strong style={{ color: '#ea580c' }}>{fmt(alert.details.wasteValue)}</strong></div>
                      )}
                    </div>
                  )}
                </div>

                {/* Các nút hành động xử lý trực tiếp */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flexShrink: 0, alignItems: 'flex-end' }}>
                  {alert.title.includes('chạm đáy') && (
                    <button
                      onClick={() => onNav?.('warehouse-transfer')}
                      style={{
                        border: 'none', background: '#00a884', color: '#fff',
                        padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      📦 Tạo lệnh chuyển kho
                    </button>
                  )}

                  {alert.title.includes('Hàng sắp hết tại Kho Tổng') && (
                    <button
                      onClick={() => onNav?.('import')}
                      style={{
                        border: 'none', background: '#2563eb', color: '#fff',
                        padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      + Nhập hàng NCC
                    </button>
                  )}

                  {alert.title.includes('ĐÃ HẾT HẠN') && (
                    <button
                      onClick={() => onNav?.('warehouse-disposal')}
                      style={{
                        border: 'none', background: '#dc2626', color: '#fff',
                        padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer'
                      }}
                    >
                      ✕ Lập phiếu tiêu hủy
                    </button>
                  )}

                  {!alert.isResolved ? (
                    <button
                      onClick={() => handleResolve(alert.id)}
                      style={{
                        border: '1px solid #d1d5db', background: '#fff', color: '#374151',
                        padding: '5px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer'
                      }}
                    >
                      ✓ Đã xử lý xong
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, color: '#10b981', fontWeight: 600 }}>✓ Đã giải quyết</span>
                  )}
                </div>

              </div>
            )
          })
        )}
      </div>

    </div>
  )
}