import { useState } from 'react'

function fmt(n: number) {
  return n.toLocaleString('vi-VN') + '₫'
}

type Promotion = {
  id: string
  code: string
  name: string
  description: string
  type: 'VOUCHER' | 'AUTO'
  scope: 'all' | 'cn01' | 'cn02'
  scopeName: string
  discountText: string
  conditionText: string
  startDate: string
  endDate: string
  usedCount: number
  maxUsage: number
  discountCost: number
  status: 'active' | 'scheduled' | 'ended'
}

const initialPromotions: Promotion[] = [
  {
    id: 'PRM-01',
    code: 'CHAOBANMOI',
    name: 'Ưu đãi Khách hàng mới',
    description: 'Giảm 20% tối đa 30.000đ cho khách hàng quét mã lần đầu',
    type: 'VOUCHER',
    scope: 'all',
    scopeName: 'Toàn hệ thống',
    discountText: 'Giảm 20%',
    conditionText: 'Tối đa 30.000đ · Đơn từ 50.000đ',
    startDate: '2026-08-01',
    endDate: '2026-09-30',
    usedCount: 342,
    maxUsage: 1000,
    discountCost: 6840000,
    status: 'active',
  },
  {
    id: 'PRM-02',
    code: 'HAPPYHOUR1417',
    name: 'Giờ vàng Happy Hour (14h–17h)',
    description: 'Giảm thẳng 15.000đ trực tiếp cho hóa đơn đồ uống trên 60.000đ',
    type: 'AUTO',
    scope: 'cn01',
    scopeName: 'Cơ sở 1 – Q.1',
    discountText: 'Giảm 15.000đ',
    conditionText: 'Đơn từ 60.000đ',
    startDate: '2026-08-10',
    endDate: '2026-09-15',
    usedCount: 218,
    maxUsage: 500,
    discountCost: 3270000,
    status: 'active',
  },
  {
    id: 'PRM-03',
    code: 'SUMMERDRINK',
    name: 'Lễ hội Trà trái cây mùa hè',
    description: 'Giảm 10% cho toàn bộ nhóm sản phẩm Trà và Nước ép',
    type: 'AUTO',
    scope: 'all',
    scopeName: 'Toàn hệ thống',
    discountText: 'Giảm 10%',
    conditionText: 'Tối đa 50.000đ · Đơn từ 0đ',
    startDate: '2026-07-01',
    endDate: '2026-07-31',
    usedCount: 1850,
    maxUsage: 2000,
    discountCost: 14800000,
    status: 'ended',
  },
  {
    id: 'PRM-04',
    code: 'khuTruongCn2',
    name: 'Tuần lễ Khai trương Cơ sở 2',
    description: 'Đồng giá giảm 30% mừng điểm bán mới tại Phú Nhuận',
    type: 'VOUCHER',
    scope: 'cn02',
    scopeName: 'Cơ sở 2 – P.Nhuận',
    discountText: 'Giảm 30%',
    conditionText: 'Tối đa 40.000đ · Đơn từ 40.000đ',
    startDate: '2026-09-10',
    endDate: '2026-09-20',
    usedCount: 0,
    maxUsage: 600,
    discountCost: 0,
    status: 'scheduled',
  },
]

export default function Promotions() {
  const [promos] = useState<Promotion[]>(initialPromotions)
  const [scopeFilter, setScopeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const filtered = promos.filter(p => {
    if (scopeFilter !== 'all' && p.scope !== scopeFilter) return false
    if (statusFilter !== 'all' && p.status !== statusFilter) return false
    return true
  })

  const activeCount = promos.filter(p => p.status === 'active').length
  const totalUsedCount = promos.reduce((sum, p) => sum + p.usedCount, 0)
  const totalDiscountCost = promos.reduce((sum, p) => sum + p.discountCost, 0)

  return (
    <div style={{ padding: '20px 24px', color: '#1f2937' }}>
      {/* 1. Hàng chỉ số KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 18 }}>
        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Đang chạy</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#059669', margin: '4px 0 2px' }}>
            {activeCount} chiến dịch
          </div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Đang kích hoạt trên POS</div>
        </div>

        <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase' }}>Lượt sử dụng tích lũy</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>
            {totalUsedCount.toLocaleString('vi-VN')} lượt
          </div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Áp dụng thành công vào bill</div>
        </div>

        <div style={{ background: '#fff', border: '1.5px solid #ffedd5', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#c2410c', textTransform: 'uppercase' }}>Chi phí chiết khấu chuỗi</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#ea580c', margin: '4px 0 2px' }}>
            {fmt(totalDiscountCost)}
          </div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Khoản tiền giảm trừ cho khách</div>
        </div>

        <div style={{ background: '#fff', border: '1.5px solid #ffedd5', borderRadius: 8, padding: '14px 18px' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#0369a1', textTransform: 'uppercase' }}>Doanh số kích cầu (Gross)</div>
          <div style={{ fontSize: 24, fontWeight: 800, color: '#0284c7', margin: '4px 0 2px' }}>
            198.550.000₫
          </div>
          <div style={{ fontSize: 11.5, color: '#6b7280' }}>Chi phí chiếm <strong>12.5%</strong></div>
        </div>
      </div>

      {/* 2. Thanh lọc */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
            <span style={{ color: '#4b5563', fontWeight: 500 }}>Phạm vi áp dụng:</span>
            <select
              value={scopeFilter}
              onChange={e => setScopeFilter(e.target.value)}
              style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả phạm vi</option>
              <option value="all">🌐 Toàn hệ thống</option>
              <option value="cn01">🏬 Cơ sở 1 – Q.1</option>
              <option value="cn02">🏬 Cơ sở 2 – P.Nhuận</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
            <span style={{ color: '#4b5563', fontWeight: 500 }}>Trạng thái:</span>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              style={{ padding: '6px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang chạy</option>
              <option value="scheduled">Sắp chạy</option>
              <option value="ended">Đã dừng</option>
            </select>
          </div>
        </div>

        <span style={{ fontSize: 12, color: '#6b7280' }}>
          Đang hiển thị <strong>{filtered.length}</strong> chiến dịch
        </span>
      </div>

      {/* 3. Bảng dữ liệu Khuyến mãi */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5, minWidth: 980 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e5e7eb', background: '#fafbfc' }}>
                <th style={{ padding: '12px 14px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280' }}>
                  MÃ & TÊN CHƯƠNG TRÌNH
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 145, whiteSpace: 'nowrap' }}>
                  PHẠM VI
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 175, whiteSpace: 'nowrap' }}>
                  MỨC GIẢM
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 180, whiteSpace: 'nowrap' }}>
                  THỜI GIAN ÁP DỤNG
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 110, whiteSpace: 'nowrap' }}>
                  LƯỢT DÙNG
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'right', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 115, whiteSpace: 'nowrap' }}>
                  CHI PHÍ GIẢM
                </th>
                <th style={{ padding: '12px 10px', textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#6b7280', width: 95, whiteSpace: 'nowrap' }}>
                  TRẠNG THÁI
                </th>
                <th style={{ padding: '12px 14px', textAlign: 'right', width: 155, whiteSpace: 'nowrap' }}>
                  THAO TÁC
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(p => {
                const percent = Math.min(100, Math.round((p.usedCount / p.maxUsage) * 100))

                return (
                  <tr key={p.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    {/* Cột 1: Mã & Tên chương trình */}
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <span style={{
                          background: '#ecfdf5',
                          color: '#047857',
                          border: '1px solid #a7f3d0',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontSize: 10.5,
                          fontWeight: 700,
                          fontFamily: 'monospace'
                        }}>
                          {p.code}
                        </span>
                        <span style={{
                          background: '#f1f5f9',
                          color: '#64748b',
                          padding: '1px 6px',
                          borderRadius: 4,
                          fontSize: 10.5,
                          fontWeight: 500
                        }}>
                          {p.type === 'VOUCHER' ? 'Mã Voucher' : 'Tự động'}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 13 }}>{p.name}</div>
                      <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2, lineHeight: 1.35 }}>
                        {p.description}
                      </div>
                    </td>

                    {/* Cột 2: Phạm vi (Chống gãy dòng) */}
                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        padding: '3px 8px',
                        borderRadius: 9999,
                        fontSize: 11,
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        background: p.scope === 'all' ? '#eff6ff' : '#fef3c7',
                        color: p.scope === 'all' ? '#1d4ed8' : '#92400e',
                        border: `1px solid ${p.scope === 'all' ? '#bfdbfe' : '#fde68a'}`
                      }}>
                        <span>{p.scope === 'all' ? '🌐' : '🏬'}</span>
                        <span>{p.scopeName}</span>
                      </span>
                    </td>

                    {/* Cột 3: Mức giảm */}
                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                      <div style={{ color: '#059669', fontWeight: 700, fontSize: 13 }}>
                        {p.discountText}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#64748b', marginTop: 1 }}>
                        {p.conditionText}
                      </div>
                    </td>

                    {/* Cột 4: Thời gian áp dụng (Chống gãy ngày) */}
                    <td style={{ padding: '12px 10px', whiteSpace: 'nowrap' }}>
                      <span style={{ fontSize: 11.5, color: '#334155', fontFamily: 'monospace' }}>
                        {p.startDate} → {p.endDate}
                      </span>
                    </td>

                    {/* Cột 5: Lượt dùng */}
                    <td style={{ padding: '12px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', fontSize: 12 }}>
                        {p.usedCount} <span style={{ color: '#94a3b8', fontWeight: 400 }}>/ {p.maxUsage}</span>
                      </div>
                      <div style={{ width: 64, height: 4, background: '#e2e8f0', borderRadius: 9999, margin: '5px auto 0', overflow: 'hidden' }}>
                        <div style={{ width: `${percent}%`, height: '100%', background: '#059669' }} />
                      </div>
                    </td>

                    {/* Cột 6: Chi phí giảm */}
                    <td style={{ padding: '12px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <strong style={{ color: p.discountCost > 0 ? '#ea580c' : '#94a3b8', fontSize: 12.5 }}>
                        {fmt(p.discountCost)}
                      </strong>
                    </td>

                    {/* Cột 7: Trạng thái */}
                    <td style={{ padding: '12px 10px', textAlign: 'center', whiteSpace: 'nowrap' }}>
                      {p.status === 'active' && (
                        <span style={{ color: '#059669', background: '#ecfdf5', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                          Đang chạy
                        </span>
                      )}
                      {p.status === 'scheduled' && (
                        <span style={{ color: '#0284c7', background: '#f0f9ff', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700 }}>
                          Sắp chạy
                        </span>
                      )}
                      {p.status === 'ended' && (
                        <span style={{ color: '#64748b', background: '#f1f5f9', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
                          Đã dừng
                        </span>
                      )}
                    </td>

                    {/* Cột 8: Thao tác */}
                    <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 4 }}>
                        <button
                          style={{
                            padding: '3px 8px',
                            fontSize: 11,
                            fontWeight: 500,
                            border: '1px solid #bae6fd',
                            borderRadius: 4,
                            background: '#f0f9ff',
                            color: '#0284c7',
                            cursor: 'pointer'
                          }}
                        >
                          Hiệu quả
                        </button>
                        <button
                          style={{
                            padding: '3px 8px',
                            fontSize: 11,
                            fontWeight: 500,
                            border: '1px solid #cbd5e1',
                            borderRadius: 4,
                            background: '#fff',
                            color: '#334155',
                            cursor: 'pointer'
                          }}
                        >
                          Sửa
                        </button>
                        {p.status !== 'ended' && (
                          <button
                            style={{
                              padding: '3px 8px',
                              fontSize: 11,
                              fontWeight: 500,
                              border: '1px solid #fecaca',
                              borderRadius: 4,
                              background: '#fff5f5',
                              color: '#dc2626',
                              cursor: 'pointer'
                            }}
                          >
                            Dừng
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}