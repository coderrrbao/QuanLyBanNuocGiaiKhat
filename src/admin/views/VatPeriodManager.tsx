import { useState } from 'react'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

export type TaxPeriodItem = {
  id: string
  year: number
  periodCode: string          // 'Q1', 'Q2', 'M07', 'M08'...
  periodTitle: string         // 'Quý 2/2026' hoặc 'Tháng 08/2025'
  periodType: 'QUARTER' | 'MONTH'
  timeRange: string           // '01/04 - 30/06'
  deadline: string            // 'YYYY-MM-DD'
  turnover: number            // Doanh thu tính thuế
  outputVat: number           // VAT bán ra (đầu ra từ invoice)
  inputVat: number            // VAT nhập vào (đầu vào từ kho/opex)
  status: 'PAID' | 'PENDING'  // Đã nộp hoặc Chưa nộp
  paidAt?: string
  bankRef?: string
}

// Dữ liệu mẫu minh họa đan xen: Năm 2026 khai theo Quý, Năm 2025 từng khai theo Tháng (do năm 2024 > 50 tỷ)
const initialTaxPeriods: TaxPeriodItem[] = [
  // Năm 2026: Áp dụng khai theo Quý
  {
    id: 'TP-2026-Q3',
    year: 2026,
    periodCode: 'Q3',
    periodTitle: 'Quý 3 / 2026',
    periodType: 'QUARTER',
    timeRange: '01/07/2026 - 30/09/2026',
    deadline: '2026-10-31',
    turnover: 12450000000,
    outputVat: 48500000,
    inputVat: 31200000,
    status: 'PENDING',
  },
  {
    id: 'TP-2026-Q2',
    year: 2026,
    periodCode: 'Q2',
    periodTitle: 'Quý 2 / 2026',
    periodType: 'QUARTER',
    timeRange: '01/04/2026 - 30/06/2026',
    deadline: '2026-07-31',
    turnover: 11800000000,
    outputVat: 42100000,
    inputVat: 29000000,
    status: 'PAID',
    paidAt: '2026-07-28 10:15',
    bankRef: 'MB-TAX-982341',
  },
  {
    id: 'TP-2026-Q1',
    year: 2026,
    periodCode: 'Q1',
    periodTitle: 'Quý 1 / 2026',
    periodType: 'QUARTER',
    timeRange: '01/01/2026 - 31/03/2026',
    deadline: '2026-04-30',
    turnover: 10900000000,
    outputVat: 39800000,
    inputVat: 26400000,
    status: 'PAID',
    paidAt: '2026-04-25 14:20',
    bankRef: 'VCB-TAX-771923',
  },

  // Năm 2025: Doanh thu năm 2024 vượt 50 tỷ => Kê khai xen kẽ theo Tháng
  {
    id: 'TP-2025-M12',
    year: 2025,
    periodCode: 'M12',
    periodTitle: 'Tháng 12 / 2025',
    periodType: 'MONTH',
    timeRange: '01/12/2025 - 31/12/2025',
    deadline: '2026-01-20',
    turnover: 4200000000,
    outputVat: 17200000,
    inputVat: 11800000,
    status: 'PAID',
    paidAt: '2026-01-18 09:30',
    bankRef: 'BIDV-TAX-102938',
  },
  {
    id: 'TP-2025-M11',
    year: 2025,
    periodCode: 'M11',
    periodTitle: 'Tháng 11 / 2025',
    periodType: 'MONTH',
    timeRange: '01/11/2025 - 30/11/2025',
    deadline: '2025-12-20',
    turnover: 3950000000,
    outputVat: 15600000,
    inputVat: 10200000,
    status: 'PAID',
    paidAt: '2025-12-19 16:45',
    bankRef: 'MB-TAX-443219',
  },
]

export default function VatPeriodManager() {
  const [taxPeriods, setTaxPeriods] = useState<TaxPeriodItem[]>(initialTaxPeriods)
  const [filterYear, setFilterYear] = useState<string>('all')
  const [filterType, setFilterType] = useState<string>('all')

  // Modal xác nhận nộp tiền
  const [activeModalPeriod, setActiveModalPeriod] = useState<TaxPeriodItem | null>(null)
  const [bankRefCode, setBankRefCode] = useState('')

  // Lọc dữ liệu hiển thị theo bảng
  const displayList = taxPeriods.filter(item => {
    if (filterYear !== 'all' && item.year.toString() !== filterYear) return false
    if (filterType !== 'all' && item.periodType !== filterType) return false
    return true
  })

  // Hàm đánh giá mức độ khẩn cấp của kỳ nộp thuế (so với ngày hệ thống)
  const getDeadlineAlert = (item: TaxPeriodItem) => {
    if (item.status === 'PAID') {
      return { level: 'done', text: 'Đã hoàn tất nghĩa vụ', color: '#047857', bg: '#ecfdf5' }
    }
    const today = new Date('2026-09-05') // Ngày mốc hệ thống
    const dl = new Date(item.deadline)
    const diffDays = Math.ceil((dl.getTime() - today.getTime()) / (1000 * 3600 * 24))

    if (diffDays < 0) {
      return { level: 'overdue', text: `Quá hạn ${Math.abs(diffDays)} ngày`, color: '#b91c1c', bg: '#fef2f2' }
    }
    if (diffDays <= 15) {
      return { level: 'urgent', text: `Còn ${diffDays} ngày phải nộp`, color: '#b45309', bg: '#fffbeb' }
    }
    return { level: 'normal', text: `Hạn: ${item.deadline}`, color: '#4b5563', bg: '#f3f4f6' }
  }

  const handleSavePayment = () => {
    if (!activeModalPeriod) return
    setTaxPeriods(prev => prev.map(p => {
      if (p.id !== activeModalPeriod.id) return p
      return {
        ...p,
        status: 'PAID',
        paidAt: '2026-09-05 20:20',
        bankRef: bankRefCode || 'UNC-KHO-BAC-GDT',
      }
    }))
    setActiveModalPeriod(null)
    setBankRefCode('')
  }

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>
      
      {/* 1. Header & Giải thích căn cứ pháp lý */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 700, color: '#111827', margin: 0 }}>Sổ Kê khai & Quyết toán Thuế VAT Toàn Chuỗi</h1>
        <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>
          Tự động phân loại kỳ theo <strong>Quý (DT năm trước ≤ 50 tỷ)</strong> hoặc <strong>Tháng (DT năm trước &gt; 50 tỷ)</strong> theo Nghị định 126/2020/NĐ-CP.
        </p>
      </div>

      {/* 2. Thanh lọc Bảng: Năm & Loại chu kỳ */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '12px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Năm tính thuế:</label>
          <select
            value={filterYear}
            onChange={e => setFilterYear(e.target.value)}
            style={{ padding: '5px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả các năm</option>
            <option value="2026">Năm 2026 (Theo Quý)</option>
            <option value="2025">Năm 2025 (Theo Tháng)</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 12.5, color: '#6b7280', fontWeight: 500 }}>Hình thức chu kỳ:</label>
          <select
            value={filterType}
            onChange={e => setFilterType(e.target.value)}
            style={{ padding: '5px 10px', fontSize: 12.5, border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', outline: 'none' }}
          >
            <option value="all">Tất cả hình thức</option>
            <option value="QUARTER">Kê khai theo Quý</option>
            <option value="MONTH">Kê khai theo Tháng</option>
          </select>
        </div>

        <div style={{ marginLeft: 'auto', fontSize: 12, color: '#9ca3af' }}>
          Tổng cộng <strong>{displayList.length}</strong> kỳ kê khai
        </div>
      </div>

      {/* 3. Bảng dữ liệu thống nhất */}
      <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#fafbfc', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Kỳ kê khai</th>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Thời gian tính</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Doanh thu bán</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>VAT Bán ra (+)</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>VAT Nhập vào (-)</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>VAT Thực nộp</th>
              <th style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Hạn chót & Nhắc nhở</th>
              <th style={{ padding: '10px 16px', textAlign: 'right', width: 130 }}></th>
            </tr>
          </thead>
          <tbody>
            {displayList.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ padding: '28px 16px', textAlign: 'center', color: '#9ca3af' }}>
                  Không có kỳ kê khai nào khớp với bộ lọc.
                </td>
              </tr>
            ) : (
              displayList.map(row => {
                const netTax = Math.max(0, row.outputVat - row.inputVat)
                const alertInfo = getDeadlineAlert(row)

                return (
                  <tr key={row.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    {/* Tên kỳ & Thẻ phân biệt Quý/Tháng */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: row.periodType === 'QUARTER' ? '#eff6ff' : '#f5f3ff',
                          color: row.periodType === 'QUARTER' ? '#1d4ed8' : '#6d28d9',
                          border: `1px solid ${row.periodType === 'QUARTER' ? '#bfdbfe' : '#ddd6fe'}`
                        }}>
                          {row.periodType === 'QUARTER' ? 'KỲ QUÝ' : 'KỲ THÁNG'}
                        </span>
                        <strong style={{ color: '#111827' }}>{row.periodTitle}</strong>
                      </div>
                    </td>

                    {/* Khoảng thời gian */}
                    <td style={{ padding: '12px 16px', color: '#6b7280', fontSize: 12 }}>
                      {row.timeRange}
                    </td>

                    {/* Doanh thu */}
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#374151' }}>
                      {fmt(row.turnover)}
                    </td>

                    {/* VAT Đầu ra */}
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#111827', fontWeight: 500 }}>
                      {fmt(row.outputVat)}
                    </td>

                    {/* VAT Đầu vào (Kho/Chi phí) */}
                    <td style={{ padding: '12px 16px', textAlign: 'right', color: '#6b7280' }}>
                      {fmt(row.inputVat)}
                    </td>

                    {/* Tiền thực nộp */}
                    <td style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 700, color: '#00a884', fontSize: 13.5 }}>
                      {fmt(netTax)}
                    </td>

                    {/* Hạn chót & Nhắc nhở */}
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11.5,
                        fontWeight: 600,
                        color: alertInfo.color,
                        background: alertInfo.bg,
                        padding: '3px 8px',
                        borderRadius: 4,
                      }}>
                        {alertInfo.level === 'urgent' && '⚠️ '}
                        {alertInfo.level === 'overdue' && '🚨 '}
                        {alertInfo.level === 'done' && '✓ '}
                        {alertInfo.text}
                      </div>
                      <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                        Hạn Kho bạc: {row.deadline}
                      </div>
                    </td>

                    {/* Hành động xác nhận hoặc hiển thị số chứng từ */}
                    <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                      {row.status === 'PENDING' ? (
                        <button
                          onClick={() => setActiveModalPeriod(row)}
                          style={{
                            border: 'none',
                            background: '#00a884',
                            color: '#fff',
                            padding: '6px 12px',
                            borderRadius: 4,
                            fontSize: 12,
                            fontWeight: 500,
                            cursor: 'pointer',
                          }}
                        >
                          Xác nhận nộp
                        </button>
                      ) : (
                        <div style={{ fontSize: 11, textAlign: 'right' }}>
                          <div style={{ color: '#059669', fontWeight: 500 }}>{row.paidAt?.slice(0, 10)}</div>
                          <div style={{ color: '#9ca3af', fontFamily: 'monospace' }}>{row.bankRef}</div>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 4. Modal xác nhận nộp tiền vào Kho bạc */}
      {activeModalPeriod && (
        <div
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0, 0, 0, 0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16
          }}
          onClick={() => setActiveModalPeriod(null)}
        >
          <div style={{ background: '#fff', borderRadius: 8, width: '100%', maxWidth: 460, padding: 20 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#111827', marginBottom: 12 }}>
              Xác nhận nộp thuế: {activeModalPeriod.periodTitle}
            </div>

            <div style={{ background: '#fafbfc', border: '1px solid #e5e7eb', borderRadius: 6, padding: 12, marginBottom: 14, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ color: '#6b7280' }}>Khoản nộp Ngân sách Nhà nước:</span>
                <strong style={{ color: '#00a884', fontSize: 14 }}>{fmt(Math.max(0, activeModalPeriod.outputVat - activeModalPeriod.inputVat))}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6b7280' }}>Hạn chót quy định:</span>
                <span>{activeModalPeriod.deadline}</span>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 12, color: '#6b7280', marginBottom: 4 }}>
                Mã giao dịch ngân hàng / Số Ủy nhiệm chi (UNC):
              </label>
              <input
                type="text"
                placeholder="VD: UNC-MB-20261028-09"
                value={bankRefCode}
                onChange={e => setBankRefCode(e.target.value)}
                style={{ width: '100%', padding: '7px 10px', fontSize: 13, border: '1px solid #d1d5db', borderRadius: 6, outline: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                onClick={() => setActiveModalPeriod(null)}
                style={{ border: '1px solid #d1d5db', background: '#fff', padding: '6px 14px', borderRadius: 6, fontSize: 12.5, cursor: 'pointer' }}
              >
                Hủy
              </button>
              <button
                onClick={handleSavePayment}
                style={{ border: 'none', background: '#00a884', color: '#fff', padding: '6px 16px', borderRadius: 6, fontSize: 12.5, fontWeight: 500, cursor: 'pointer' }}
              >
                Lưu xác nhận đã nộp
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}