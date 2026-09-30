import { useMemo, useState, useEffect } from 'react'

export type DataPoint = {
  date: string       // 'YYYY-MM-DD' hoặc 'DD/MM'
  label?: string      // '05/08'
  cn01: number        // Doanh thu CS1
  cn02: number        // Doanh thu CS2
}

interface Props {
  data: DataPoint[]
  height?: number
  defaultMode?: 'AUTO' | 'BAR' | 'AREA'
}

function fmtM(n: number) {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'tr'
  if (n >= 1000) return (n / 1000).toFixed(0) + 'k'
  return n.toLocaleString('vi-VN') + '₫'
}

export default function AdaptiveChart({ data, height = 180, defaultMode = 'AUTO' }: Props) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  
  // Tự động phân loại: <= 12 ngày dùng cột, > 12 ngày dùng miền
  const autoType = data.length <= 12 ? 'BAR' : 'AREA'
  const [chartType, setChartType] = useState<'BAR' | 'AREA'>(defaultMode === 'AUTO' ? autoType : defaultMode)

  // Cập nhật khi dữ liệu thay đổi số lượng ngày
  useEffect(() => {
    if (defaultMode === 'AUTO') {
      setChartType(data.length <= 12 ? 'BAR' : 'AREA')
    }
  }, [data.length, defaultMode])

  const maxVal = useMemo(() => {
    const max = Math.max(...data.map(d => d.cn01 + d.cn02), 1)
    return Math.ceil(max * 1.2 / 1000000) * 1000000 // Làm tròn chẵn triệu
  }, [data])

  // Tính toán tọa độ đường cong mượt mà SVG
  const areaPaths = useMemo(() => {
    if (data.length < 2) return null

    const width = 1000
    const paddingLeft = 45 // Chừa chỗ cho nhãn trục Y
    const paddingRight = 15
    const usableW = width - paddingLeft - paddingRight
    const usableH = height - 38
    const step = usableW / (data.length - 1)

    // Tọa độ Tổng CS1 + CS2
    const ptsTotal = data.map((d, i) => {
      const x = paddingLeft + i * step
      const y = height - 24 - ((d.cn01 + d.cn02) / maxVal) * usableH
      return [x, y]
    })

    // Tọa độ CS1
    const ptsCS1 = data.map((d, i) => {
      const x = paddingLeft + i * step
      const y = height - 24 - (d.cn01 / maxVal) * usableH
      return [x, y]
    })

    // Thuật toán Bezier tạo đường uốn lượn tự nhiên
    const createCurve = (pts: number[][]) => {
      let d = `M ${pts[0][0]} ${pts[0][1]}`
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i]
        const [x1, y1] = pts[i + 1]
        const cpx = (x0 + x1) / 2
        d += ` C ${cpx} ${y0}, ${cpx} ${y1}, ${x1} ${y1}`
      }
      return d
    }

    const lineTotal = createCurve(ptsTotal)
    const areaTotal = `${lineTotal} L ${ptsTotal[ptsTotal.length - 1][0]} ${height - 24} L ${ptsTotal[0][0]} ${height - 24} Z`

    const lineCS1 = createCurve(ptsCS1)
    const areaCS1 = `${lineCS1} L ${ptsCS1[ptsCS1.length - 1][0]} ${height - 24} L ${ptsCS1[0][0]} ${height - 24} Z`

    return { lineTotal, areaTotal, lineCS1, areaCS1, ptsTotal, ptsCS1, paddingLeft, step }
  }, [data, height, maxVal])

  const labelInterval = Math.max(1, Math.ceil(data.length / 7))

  return (
    <div style={{ width: '100%', position: 'relative', userSelect: 'none' }}>
      
      {/* Thanh chuyển đổi chế độ Cột / Miền */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 14, fontSize: 11.5, color: '#6b7280' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, background: '#00a884', borderRadius: 2 }} /> Cơ sở 1 (Q.1)
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 10, height: 10, background: '#6366f1', borderRadius: 2 }} /> Cơ sở 2 (P.Nhuận)
          </span>
        </div>

        {/* Nút bấm chuyển dạng biểu đồ */}
        <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: 2, borderRadius: 6, border: '1px solid #e2e8f0' }}>
          <button
            type="button"
            onClick={() => setChartType('BAR')}
            style={{
              border: 'none',
              background: chartType === 'BAR' ? '#fff' : 'transparent',
              color: chartType === 'BAR' ? '#0f172a' : '#64748b',
              padding: '3px 9px', borderRadius: 4, fontSize: 11, fontWeight: chartType === 'BAR' ? 700 : 500,
              cursor: 'pointer', boxShadow: chartType === 'BAR' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
          >
            📊 Cột
          </button>
          <button
            type="button"
            onClick={() => setChartType('AREA')}
            style={{
              border: 'none',
              background: chartType === 'AREA' ? '#fff' : 'transparent',
              color: chartType === 'AREA' ? '#0f172a' : '#64748b',
              padding: '3px 9px', borderRadius: 4, fontSize: 11, fontWeight: chartType === 'AREA' ? 700 : 500,
              cursor: 'pointer', boxShadow: chartType === 'AREA' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
            }}
          >
            📈 Miền mượt
          </button>
        </div>
      </div>

      {/* 1. DẠNG BIỂU ĐỒ CỘT */}
      {chartType === 'BAR' && (
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: data.length > 20 ? 3 : 8, height, paddingTop: 16, boxSizing: 'border-box' }}>
          {data.map((d, i) => {
            const total = d.cn01 + d.cn02
            const h1 = Math.round((d.cn01 / maxVal) * (height - 48))
            const h2 = Math.round((d.cn02 / maxVal) * (height - 48))
            const isHovered = hoveredIdx === i

            return (
              <div
                key={d.date}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, position: 'relative', cursor: 'pointer' }}
              >
                {data.length <= 14 && (
                  <span style={{ fontSize: 9, color: isHovered ? '#00a884' : '#9ca3af', fontFamily: 'monospace', fontWeight: isHovered ? 700 : 500 }}>
                    {fmtM(total)}
                  </span>
                )}

                <div style={{
                  width: '100%', maxWidth: data.length > 20 ? 18 : 32, display: 'flex', flexDirection: 'column', gap: 1,
                  filter: isHovered ? 'brightness(1.15)' : 'none', transition: 'all 0.12s'
                }}>
                  <div style={{ width: '100%', height: Math.max(h1, 3), background: '#00a884', borderRadius: '3px 3px 0 0' }} />
                  <div style={{ width: '100%', height: Math.max(h2, 3), background: '#6366f1', borderRadius: '0 0 2px 2px' }} />
                </div>

                {/* Nhãn ngày */}
                {(data.length <= 14 || i % labelInterval === 0) && (
                  <span style={{ fontSize: 10, color: isHovered ? '#00a884' : '#64748b', fontWeight: isHovered ? 700 : 500, whiteSpace: 'nowrap' }}>
                    {d.label || d.date}
                  </span>
                )}

                {isHovered && (
                  <div style={{
                    position: 'absolute', bottom: 'calc(100% + 6px)', zIndex: 40, background: '#0f172a',
                    color: '#fff', padding: '6px 10px', borderRadius: 6, fontSize: 11, whiteSpace: 'nowrap',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.3)', pointerEvents: 'none'
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>{d.label || d.date}</div>
                    <div style={{ color: '#34d399' }}>CS1: {d.cn01.toLocaleString('vi-VN')}₫</div>
                    <div style={{ color: '#a5b4fc' }}>CS2: {d.cn02.toLocaleString('vi-VN')}₫</div>
                    <div style={{ borderTop: '1px solid #334155', marginTop: 3, paddingTop: 2, fontWeight: 700 }}>
                      Tổng: {total.toLocaleString('vi-VN')}₫
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* 2. DẠNG BIỂU ĐỒ MIỀN SVG */}
      {chartType === 'AREA' && areaPaths && (
        <div style={{ height, width: '100%', position: 'relative' }}>
          <svg
            viewBox={`0 0 1000 ${height}`}
            style={{ width: '100%', height: '100%', overflow: 'visible' }}
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="hqGradTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
              </linearGradient>
              <linearGradient id="hqGradCS1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00a884" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#00a884" stopOpacity="0.05" />
              </linearGradient>
            </defs>

            {/* Thước đo trục Y & Đường lưới ngang */}
            {[1, 0.66, 0.33].map(ratio => {
              const yPos = height - 24 - ratio * (height - 38)
              const val = Math.round(maxVal * ratio)
              return (
                <g key={ratio}>
                  <text x="5" y={yPos + 4} fill="#94a3b8" fontSize="10" fontFamily="monospace">
                    {fmtM(val)}
                  </text>
                  <line x1="45" y1={yPos} x2="985" y2={yPos} stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
                </g>
              )
            })}

            {/* Vùng miền & Đường cong nét */}
            <path d={areaPaths.areaTotal} fill="url(#hqGradTotal)" />
            <path d={areaPaths.lineTotal} fill="none" stroke="#6366f1" strokeWidth="2.5" />

            <path d={areaPaths.areaCS1} fill="url(#hqGradCS1)" />
            <path d={areaPaths.lineCS1} fill="none" stroke="#00a884" strokeWidth="2.5" />

            {/* Trục hoành */}
            <line x1="45" y1={height - 24} x2="985" y2={height - 24} stroke="#cbd5e1" strokeWidth="1.2" />

            {/* Hiển thị điểm hover */}
            {hoveredIdx !== null && (
              <g>
                <line
                  x1={areaPaths.ptsTotal[hoveredIdx][0]}
                  y1="10"
                  x2={areaPaths.ptsTotal[hoveredIdx][0]}
                  y2={height - 24}
                  stroke="#94a3b8"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
                <circle cx={areaPaths.ptsTotal[hoveredIdx][0]} cy={areaPaths.ptsTotal[hoveredIdx][1]} r="5" fill="#6366f1" stroke="#fff" strokeWidth="2" />
                <circle cx={areaPaths.ptsCS1[hoveredIdx][0]} cy={areaPaths.ptsCS1[hoveredIdx][1]} r="5" fill="#00a884" stroke="#fff" strokeWidth="2" />
              </g>
            )}
          </svg>

          {/* Vùng bắt sự kiện chuột trên từng điểm của biểu đồ miền */}
          <div style={{ position: 'absolute', inset: 0, left: 45, right: 15, display: 'flex' }}>
            {data.map((d, i) => (
              <div
                key={d.date}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ flex: 1, height: '100%', cursor: 'crosshair', position: 'relative' }}
              >
                {hoveredIdx === i && (
                  <div style={{
                    position: 'absolute',
                    bottom: '75%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 50,
                    background: '#0f172a',
                    color: '#fff',
                    padding: '6px 10px',
                    borderRadius: 6,
                    fontSize: 11,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
                    pointerEvents: 'none'
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: 2 }}>{d.label || d.date}</div>
                    <div style={{ color: '#34d399' }}>CS1: {d.cn01.toLocaleString('vi-VN')}₫</div>
                    <div style={{ color: '#a5b4fc' }}>CS2: {d.cn02.toLocaleString('vi-VN')}₫</div>
                    <div style={{ borderTop: '1px solid #334155', marginTop: 3, paddingTop: 2, fontWeight: 700 }}>
                      Tổng: {(d.cn01 + d.cn02).toLocaleString('vi-VN')}₫
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Nhãn ngày trục X */}
          <div style={{
            position: 'absolute', bottom: 2, left: 45, right: 15,
            display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#64748b'
          }}>
            {data.map((d, i) => {
              const isTick = i % labelInterval === 0 || i === data.length - 1
              if (!isTick) return null
              return (
                <span key={d.date} style={{ transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>
                  {d.label || d.date}
                </span>
              )
            })}
          </div>
        </div>
      )}

      {/* Footer chú giải */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, fontSize: 11, color: '#94a3b8' }}>
        <span>
          Đang hiển thị: <strong>{chartType === 'BAR' ? 'Biểu đồ Cột chi tiết' : `Biểu đồ Miền mượt mà (${data.length} ngày)`}</strong>
        </span>
        <span>Đỉnh biểu đồ: ~{fmtM(maxVal)}</span>
      </div>
    </div>
  )
}