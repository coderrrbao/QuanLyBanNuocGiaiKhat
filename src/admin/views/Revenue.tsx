import { useEffect, useMemo, useState } from 'react'
import {
  employee,
  invoice,
  inventoryTickets,
  operatingExpense,
  workShift,
  type AdminInvoiceRecord,
  type OperatingExpenseRecord,
  type WorkShiftRecord,
  type EmployeeRecord,
  type ImportTicket,
} from '../lib/api'
import { estimatedShiftHours, shiftsExceeding12Hours } from '../lib/payroll-estimate'

type Tab = 'overview' | 'purchase' | 'staff' | 'opex'

function money(value: number | string) {
  return `${Number(value).toLocaleString('vi-VN')}đ`
}

function dateOnly(value: string) {
  return value.slice(0, 10)
}

export default function Revenue({
  storeId,
  storeName,
}: {
  storeId?: number
  storeName?: string
}) {
  const [tab, setTab] = useState<Tab>('overview')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [invoices, setInvoices] = useState<AdminInvoiceRecord[]>([])
  const [imports, setImports] = useState<ImportTicket[]>([])
  const [expenses, setExpenses] = useState<OperatingExpenseRecord[]>([])
  const [shifts, setShifts] = useState<WorkShiftRecord[]>([])
  const [employees, setEmployees] = useState<EmployeeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    Promise.all([
      invoice.findAll(storeId),
      inventoryTickets.findImportTickets(storeId),
      operatingExpense.findAll({
        branchId: storeId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        approvalStatus: 'APPROVED',
      }),
      workShift.findAll({
        branchId: storeId,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
      employee.findAll(),
    ]).then(([invoiceRows, importRows, expenseRows, shiftRows, employeeRows]) => {
      if (!active) return
      setInvoices(invoiceRows)
      setImports(importRows)
      setExpenses(expenseRows)
      setShifts(shiftRows)
      setEmployees(employeeRows)
    }).catch(cause => {
      if (active) setError(cause instanceof Error ? cause.message : 'Không tải được dữ liệu báo cáo.')
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false }
  }, [storeId, fromDate, toDate])

  const filteredInvoices = useMemo(() => invoices.filter(item => {
    const date = dateOnly(item.createdAt)
    return (!fromDate || date >= fromDate) && (!toDate || date <= toDate)
  }), [invoices, fromDate, toDate])

  const paidInvoices = filteredInvoices.filter(item => item.processingStatus.toLowerCase() === 'paid')
  const cancelledInvoices = filteredInvoices.filter(item => item.processingStatus.toLowerCase() === 'cancelled')
  const grossRevenue = paidInvoices.reduce((sum, item) => sum + Number(item.totalAmount), 0)
  const discount = paidInvoices.reduce((sum, item) => sum + Number(item.discountAmount), 0)
  const netRevenue = paidInvoices.reduce((sum, item) => sum + Number(item.finalAmount), 0)
  const cashRevenue = paidInvoices
    .filter(item => item.paymentMethod === 'CASH')
    .reduce((sum, item) => sum + Number(item.finalAmount), 0)
  const bankRevenue = paidInvoices
    .filter(item => item.paymentMethod === 'bankTransfer')
    .reduce((sum, item) => sum + Number(item.finalAmount), 0)

  const laborExpenses = expenses.filter(item =>
    !item.deletedAt &&
    /lương|salary|nhân sự|thưởng|phụ cấp/i.test(`${item.title} ${item.expenseCategory}`),
  )
  const operationalExpenses = expenses.filter(item =>
    !item.deletedAt && !laborExpenses.some(laborExpense => laborExpense.expenseId === item.expenseId),
  )
  const opexTotal = operationalExpenses.reduce((sum, item) => sum + Number(item.amount), 0)
  const filteredImports = imports.filter(item => {
    const date = dateOnly(item.importTime)
    return !item.isOpeningStock
      && item.processingStatus === 'completed'
      && (!fromDate || date >= fromDate)
      && (!toDate || date <= toDate)
  })
  const purchaseTotal = filteredImports.reduce((sum, item) => sum + Number(item.totalAmount), 0)
  const laborEmployeeRows = employees.filter(item => !storeId || item.branchId === storeId)
  const laborReportRows = laborEmployeeRows.map(item => {
    const employeeShifts = shifts.filter(shift => shift.employeeId === item.employeeId)
    const hours = employeeShifts.reduce((sum, shift) => sum + estimatedShiftHours(shift), 0)
    return {
      item,
      employeeShifts,
      hours,
      estimatedCost: item.hourlyWage === null ? null : hours * Number(item.hourlyWage),
    }
  })
  const estimatedLaborCost = laborReportRows.reduce((sum, row) => sum + (row.estimatedCost ?? 0), 0)
  const unconfiguredWageCount = laborReportRows.filter(row => row.hours > 0 && row.estimatedCost === null).length
  const longShifts = shiftsExceeding12Hours(shifts)

  const groupedExpenses = useMemo(() => {
    const map = new Map<string, number>()
    operationalExpenses.forEach(item => {
      map.set(item.expenseCategory, (map.get(item.expenseCategory) ?? 0) + Number(item.amount))
    })
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [operationalExpenses])

  const categoryLabels: Record<string, string> = {
    RENT: 'Tiền thuê mặt bằng',
    ELECTRICITY: 'Tiền điện',
    WATER: 'Tiền nước',
    INTERNET: 'Internet',
    MARKETING: 'Marketing',
    MAINTENANCE: 'Sửa chữa, bảo trì',
    lossWaste: 'Hao hụt, hủy',
    ownerWithdrawal: 'Chủ rút tiền',
    OTHER: 'Khác',
  }

  const estimatedOperatingCost = purchaseTotal + opexTotal + estimatedLaborCost
  const estimatedProfit = netRevenue - estimatedOperatingCost

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: 'overview', label: 'Tổng hợp kết quả kinh doanh' },
    { id: 'purchase', label: 'Chi phí mua hàng' },
    { id: 'staff', label: 'Chi phí nhân viên' },
    { id: 'opex', label: 'Chi phí vận hành' },
  ]

  return (
    <div style={{ padding: '16px 24px', width: '100%', boxSizing: 'border-box', color: '#1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>Báo cáo chi phí & kết quả kinh doanh</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 12.5 }}>
            {storeName ? `Phạm vi: ${storeName}` : 'Phạm vi: toàn hệ thống'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ fontSize: 12, color: '#64748b' }}>Từ
            <input type="date" value={fromDate} onChange={event => setFromDate(event.target.value)} style={{ marginLeft: 6 }} />
          </label>
          <label style={{ fontSize: 12, color: '#64748b' }}>Đến
            <input type="date" value={toDate} onChange={event => setToDate(event.target.value)} style={{ marginLeft: 6 }} />
          </label>
        </div>
      </div>

      {error && <div role="alert" style={{ marginBottom: 12, borderRadius: 8, background: '#fef2f2', color: '#b91c1c', padding: '10px 12px' }}>{error}</div>}

      {loading ? (
        <div style={{ padding: 24, color: '#64748b' }}>Đang tổng hợp báo cáo...</div>
      ) : (
        <>
          <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', marginBottom: 16, gap: 4, overflowX: 'auto' }}>
            {tabs.map(item => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                style={{
                  border: 'none',
                  borderBottom: tab === item.id ? '2px solid #0d9488' : '2px solid transparent',
                  background: 'none',
                  color: tab === item.id ? '#0d9488' : '#64748b',
                  fontWeight: tab === item.id ? 800 : 600,
                  padding: '9px 12px',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === 'overview' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
                {[
                  ['Doanh thu gộp', grossRevenue, '#2563eb'],
                  ['Giảm giá / voucher', discount, '#d97706'],
                  ['Doanh thu thanh toán', netRevenue, '#059669'],
                  ['Ước tính kết quả', estimatedProfit, estimatedProfit >= 0 ? '#0d9488' : '#dc2626'],
                ].map(([label, value, color]) => (
                  <div key={String(label)} style={{ background: '#fff', border: '1px solid #e5e7eb', borderLeft: `4px solid ${color}`, borderRadius: 8, padding: 14 }}>
                    <div style={{ fontSize: 11, color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>{label}</div>
                    <div className="mono" style={{ fontSize: 19, color: String(color), fontWeight: 800, marginTop: 5 }}>{money(Number(value))}</div>
                  </div>
                ))}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
                <ReportCard title="Kết quả kinh doanh">
                  <ReportLine label="Doanh thu gộp" value={grossRevenue} />
                  <ReportLine label="Giảm giá & voucher" value={-discount} danger />
                  <ReportLine label="Doanh thu thực nhận" value={netRevenue} emphasize />
                  <ReportLine label="Chi mua hàng" value={-purchaseTotal} danger />
                  <ReportLine label="Chi nhân viên (ước tính)" value={-estimatedLaborCost} danger />
                  <ReportLine label="Chi phí vận hành" value={-opexTotal} danger />
                  <ReportLine label="Ước tính kết quả" value={estimatedProfit} emphasize={estimatedProfit >= 0} />
                </ReportCard>

                <ReportCard title="Đối soát kênh thanh toán">
                  <ReportLine label="Tiền mặt" value={cashRevenue} />
                  <ReportLine label="Chuyển khoản" value={bankRevenue} />
                  <ReportLine label="Số hóa đơn thành công" value={paidInvoices.length} currency={false} />
                  <ReportLine label="Số hóa đơn hủy" value={cancelledInvoices.length} currency={false} danger={cancelledInvoices.length > 0} />
                </ReportCard>
              </div>
            </>
          )}

          {tab === 'purchase' && (
            <>
              <ReportCard title="Tổng chi phí mua hàng">
                <ReportLine label="Giá trị phiếu nhập kho đã ghi nhận" value={purchaseTotal} emphasize />
                <ReportLine label="Phiếu nhập hoàn tất" value={filteredImports.length} currency={false} />
              </ReportCard>
              <Table headers={['Mã phiếu', 'Chi nhánh', 'Nhà cung cấp', 'Ngày nhập', 'Giá trị', 'Trạng thái']}>
                {filteredImports.map(item => (
                  <tr key={item.ticketId}>
                    <td className="mono">{item.ticketCode}</td>
                    <td>{item.branchName}</td>
                    <td>{item.supplierName || '—'}</td>
                    <td>{new Date(item.importTime).toLocaleString('vi-VN')}</td>
                    <td className="mono" style={{ fontWeight: 800, color: '#b45309' }}>{money(item.totalAmount)}</td>
                    <td>{item.processingStatus === 'completed' ? 'Hoàn tất' : item.processingStatus}</td>
                  </tr>
                ))}
                {filteredImports.length === 0 && <Empty colSpan={6} text="Chưa có phiếu mua hàng hoàn tất trong kỳ." />}
              </Table>
            </>
          )}

          {tab === 'staff' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
                <ReportCard title="Nhân sự & ca làm">
                  <ReportLine label="Nhân viên trong phạm vi" value={laborEmployeeRows.length} currency={false} />
                  <ReportLine label="Ca làm ghi nhận" value={shifts.length} currency={false} />
                  <ReportLine label="Chi phí lương ước tính theo ca" value={estimatedLaborCost} emphasize />
                </ReportCard>
              </div>
              {longShifts.length > 0 && (
                <div role="status" style={{ marginBottom: 12, padding: '10px 12px', background: '#fffbeb', color: '#92400e', borderRadius: 8, fontSize: 12.5 }}>
                  Có {longShifts.length} ca vượt 12 giờ; báo cáo vẫn tính giờ thực tế. Kiểm tra thời điểm đóng ca: {longShifts.map(shift => `${shift.shiftCode} (${shift.employeeName || 'chưa rõ nhân viên'}, ${estimatedShiftHours(shift).toFixed(1)} giờ)`).join(', ')}.
                </div>
              )}
              <Table headers={['Nhân viên', 'Mã nhân viên', 'Chi nhánh', 'Vai trò', 'Số ca', 'Giờ làm ước tính', 'Lương/giờ', 'Lương ước tính']}>
                {laborReportRows.map(({ item, employeeShifts, hours, estimatedCost }) => {
                  return (
                    <tr key={item.employeeId}>
                      <td style={{ fontWeight: 700 }}>{item.fullName}</td>
                      <td className="mono">{item.employeeCode}</td>
                      <td>{storeName || 'Theo chi nhánh nhân viên'}</td>
                      <td>{item.roleId === null ? 'Chưa phân vai trò' : `Mã vai trò ${item.roleId}`}</td>
                      <td className="mono">{employeeShifts.length}</td>
                      <td className="mono">{hours.toFixed(1)} giờ</td>
                      <td className="mono">{item.hourlyWage === null ? 'Chưa cấu hình' : money(item.hourlyWage)}</td>
                      <td className="mono">{estimatedCost === null ? 'Chưa cấu hình' : money(estimatedCost)}</td>
                    </tr>
                  )
                })}
                {laborReportRows.length === 0 && <Empty colSpan={8} text="Chưa có nhân viên trong phạm vi." />}
              </Table>
              <div style={{ marginTop: 12, padding: '10px 12px', background: '#eff6ff', color: '#1d4ed8', borderRadius: 8, fontSize: 12.5 }}>
                Lương được tính tự động từ giờ làm × lương/giờ đã cấu hình; ca chưa đóng tạm tính 8 giờ. Không cần tạo hoặc duyệt bút toán lương.
              </div>
              {unconfiguredWageCount > 0 && (
                <div role="status" style={{ marginTop: 12, padding: '10px 12px', background: '#fffbeb', color: '#92400e', borderRadius: 8, fontSize: 12.5 }}>
                  {unconfiguredWageCount} nhân viên có ca làm nhưng chưa được cấu hình lương theo giờ; chi phí ước tính chưa bao gồm các nhân viên này.
                </div>
              )}
            </>
          )}

          {tab === 'opex' && (
            <>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, marginBottom: 12 }}>
                <ReportCard title="Tổng chi phí vận hành">
                  <ReportLine label="Đã duyệt" value={opexTotal} emphasize />
                  <ReportLine label="Số bút toán" value={expenses.length} currency={false} />
                </ReportCard>
              </div>
              <Table headers={['Nhóm chi phí', 'Giá trị', 'Tỷ trọng']}>
                {groupedExpenses.map(([category, amount]) => (
                  <tr key={category}>
                    <td style={{ fontWeight: 700 }}>{categoryLabels[category] ?? category}</td>
                    <td className="mono" style={{ color: '#b45309', fontWeight: 800 }}>{money(amount)}</td>
                    <td>{opexTotal > 0 ? `${((amount / opexTotal) * 100).toFixed(1)}%` : '0%'}</td>
                  </tr>
                ))}
                {groupedExpenses.length === 0 && <Empty colSpan={3} text="Chưa có chi phí vận hành được duyệt." />}
              </Table>
            </>
          )}
        </>
      )}
    </div>
  )
}

function ReportCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8, padding: 16 }}>
      <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 10 }}>{title}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>{children}</div>
    </div>
  )
}

function ReportLine({
  label,
  value,
  currency = true,
  danger = false,
  emphasize = false,
}: {
  label: string
  value: number
  currency?: boolean
  danger?: boolean
  emphasize?: boolean
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: emphasize ? '8px 10px' : '4px 0', background: emphasize ? '#f0fdfa' : 'transparent', borderRadius: 6 }}>
      <span style={{ color: '#475569', fontWeight: emphasize ? 800 : 500 }}>{label}</span>
      <span className="mono" style={{ color: danger ? '#dc2626' : emphasize ? '#0d9488' : '#334155', fontWeight: emphasize ? 800 : 700 }}>
        {currency ? money(value) : value}
      </span>
    </div>
  )
}

function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="card-scroll" style={{ marginTop: 12, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <table style={{ minWidth: 700 }}>
        <thead><tr>{headers.map(header => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

function Empty({ colSpan, text }: { colSpan: number; text: string }) {
  return <tr><td colSpan={colSpan} style={{ textAlign: 'center', padding: 24, color: '#64748b' }}>{text}</td></tr>
}
