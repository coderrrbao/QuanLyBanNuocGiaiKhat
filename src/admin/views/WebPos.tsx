import { useState, useMemo } from 'react'
import { posProducts, toppings, stores, customers, promotions } from '../data/mockData'

function fmt(n: number) { return n.toLocaleString('vi-VN') + '₫' }

type OrderItem = {
  uid: string
  productId: number
  name: string
  size: string
  sizeIdx: number
  basePrice: number
  toppings: { id: number; name: string; price: number }[]
  sugar: number
  ice: number
  qty: number
  note: string
}

const CATS = ['Tất cả', 'Nước ép', 'Sinh tố', 'Trà', 'Cà phê', 'Trà sữa', 'Đặc biệt']
const sugarOpts = [100, 70, 50, 30, 0]
const iceOpts = [100, 70, 50, 30, 0]
const paymentMethods = ['cash', 'transfer', 'split'] as const
type PayMethod = typeof paymentMethods[number]

let uidCounter = 0
const uid = () => `item-${++uidCounter}`

export default function WebPos() {
  const [cat, setCat] = useState('Tất cả')
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState<OrderItem[]>([])
  const [orderType, setOrderType] = useState<'dine' | 'takeaway'>('dine')
  const [payMethod, setPayMethod] = useState<PayMethod>('cash')
  const [selectedBranch, setSelectedBranch] = useState(stores.filter(s => s.type === 'retail')[0]?.id ?? 0)
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null)
  const [voucherCode, setVoucherCode] = useState('')
  const [voucherApplied, setVoucherApplied] = useState(false)
  const [cashInput, setCashInput] = useState('')
  const [splitCash, setSplitCash] = useState('')
  const [splitTransfer, setSplitTransfer] = useState('')
  const [noteModal, setNoteModal] = useState<string | null>(null)
  const [configModal, setConfigModal] = useState<{ uid: string; sugar: number; ice: number; toppingIds: number[] } | null>(null)
  const [successModal, setSuccessModal] = useState(false)
  const [savedOrders, setSavedOrders] = useState<{ id: string; items: number; total: number }[]>([])

  /* ── Derived ── */
  const filtered = useMemo(() => posProducts.filter(p =>
    (cat === 'Tất cả' || p.category === cat) &&
    p.name.toLowerCase().includes(search.toLowerCase())
  ), [cat, search])

  const customer = customers.find(c => c.id === selectedCustomer)
  const memberDiscount = customer?.type === 'VIP' ? 0.1 : customer?.type === 'Regular' ? 0.05 : 0

  const promoDiscount = voucherApplied && promotions[0].active ? 0.15 : 0
  const totalDiscount = Math.max(memberDiscount, promoDiscount)

  const subtotal = order.reduce((s, it) => {
    const toppingSum = it.toppings.reduce((a, t) => a + t.price, 0)
    return s + (it.basePrice + toppingSum) * it.qty
  }, 0)

  const discountAmt = Math.round(subtotal * totalDiscount)
  const total = subtotal - discountAmt + (orderType === 'takeaway' ? order.length * 2000 : 0)
  const cashChange = cashInput ? Math.max(0, Number(cashInput) - total) : 0

  /* ── Helpers ── */
  const addProduct = (p: typeof posProducts[0]) => {
    setOrder(prev => [...prev, {
      uid: uid(), productId: p.id, name: p.name,
      size: p.sizes[0], sizeIdx: 0,
      basePrice: p.sizePrices[0],
      toppings: [], sugar: 100, ice: 100, qty: 1, note: '',
    }])
  }

  const removeItem = (u: string) => setOrder(prev => prev.filter(i => i.uid !== u))

  const changeQty = (u: string, delta: number) => setOrder(prev =>
    prev.map(i => i.uid === u ? { ...i, qty: Math.max(1, i.qty + delta) } : i))

  const changeSize = (u: string, sizeIdx: number) => setOrder(prev =>
    prev.map(i => {
      if (i.uid !== u) return i
      const p = posProducts.find(p => p.id === i.productId)!
      return { ...i, size: p.sizes[sizeIdx], sizeIdx, basePrice: p.sizePrices[sizeIdx] }
    }))

  const applyConfig = () => {
    if (!configModal) return
    setOrder(prev => prev.map(i => {
      if (i.uid !== configModal.uid) return i
      const tops = toppings.filter(t => configModal.toppingIds.includes(t.id))
        .map(t => ({ id: t.id, name: t.name, price: t.price }))
      return { ...i, sugar: configModal.sugar, ice: configModal.ice, toppings: tops }
    }))
    setConfigModal(null)
  }

  const checkout = () => {
    if (order.length === 0) return
    setSuccessModal(true)
    setOrder([])
    setVoucherCode('')
    setVoucherApplied(false)
    setCashInput('')
  }

  const saveTemp = () => {
    if (order.length === 0) return
    setSavedOrders(prev => [...prev, { id: `Tạm-${Date.now()}`, items: order.length, total }])
    setOrder([])
  }

  const openConfig = (item: OrderItem) => {
    setConfigModal({ uid: item.uid, sugar: item.sugar, ice: item.ice, toppingIds: item.toppings.map(t => t.id) })
  }

  const retailBranches = stores.filter(s => s.type === 'retail')

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden', flexDirection: 'column' }}>
      {/* Top bar */}
      <div style={{ background: '#fff', borderBottom: '1px solid #e5e7eb', padding: '10px 20px', display: 'flex', alignItems: 'center', flexShrink: 0, flexWrap: 'wrap', gap: 8 }}>
        <div style={{ fontWeight: 700, fontSize: 15, color: '#0f1117', whiteSpace: 'nowrap' }}>Tạo hóa đơn nhanh</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#6b7280' }}>Chi nhánh:</span>
          <select value={selectedBranch} onChange={e => setSelectedBranch(Number(e.target.value))} style={{ fontSize: 13 }}>
            {retailBranches.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, color: '#6b7280' }}>Khách:</span>
          <select value={selectedCustomer ?? ''} onChange={e => setSelectedCustomer(e.target.value ? Number(e.target.value) : null)} style={{ fontSize: 13 }}>
            <option value="">Khách vãng lai</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.name} ({c.type})</option>)}
          </select>
        </div>
        {savedOrders.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {savedOrders.map(s => (
              <button key={s.id} className="btn btn-secondary" style={{ fontSize: 11, padding: '4px 10px' }}>
                📋 {s.id} ({s.items} món)
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main 2-col layout */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>

        {/* LEFT: Product menu (65%) */}
        <div style={{ flex: '0 0 62%', display: 'flex', flexDirection: 'column', borderRight: '1px solid #e5e7eb', overflow: 'hidden', minWidth: 0 }}>
          {/* Search + category */}
          <div style={{ padding: '12px 16px', borderBottom: '1px solid #f3f4f6', flexShrink: 0 }}>
            <input
              type="search"
              placeholder="Tìm tên món..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: '100%', marginBottom: 10 }}
            />
            <div style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingBottom: 4 }}>
              {CATS.map(c => (
                <button key={c} onClick={() => setCat(c)} style={{ padding: '4px 12px', fontSize: 12, fontWeight: cat === c ? 600 : 400, color: cat === c ? '#0ea5a0' : '#6b7280', background: cat === c ? '#ccfbf1' : '#f4f6f8', border: '1px solid ' + (cat === c ? '#5eead4' : '#e5e7eb'), borderRadius: 9999, cursor: 'pointer', whiteSpace: 'nowrap', fontFamily: 'inherit', flexShrink: 0 }}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Product grid */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: 10 }}>
              {filtered.map(p => (
                <button
                  key={p.id}
                  onClick={() => addProduct(p)}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 10px 12px', background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 10, cursor: 'pointer', transition: 'all 0.13s', fontFamily: 'inherit', textAlign: 'center', gap: 6 }}
                  onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#0ea5a0'; (e.currentTarget as HTMLButtonElement).style.background = '#f0fdf4' }}
                  onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#e5e7eb'; (e.currentTarget as HTMLButtonElement).style.background = '#fff' }}
                >
                  {/* Emoji circle */}
                  <div style={{ width: 52, height: 52, borderRadius: '50%', background: p.color, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, marginBottom: 2, flexShrink: 0 }}>
                    {p.emoji}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: '#0f1117', lineHeight: 1.3 }}>{p.name}</div>
                  <div style={{ fontSize: 11.5, color: '#6b7280' }}>{p.sizes.join(' / ')}</div>
                  <div className="mono" style={{ fontSize: 13, fontWeight: 700, color: '#0ea5a0' }}>{fmt(p.sizePrices[0])}</div>
                  {p.stock < 20 && (
                    <div style={{ fontSize: 10, color: '#ef4444', fontWeight: 600 }}>Còn {p.stock}</div>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT: Invoice panel (35%) */}
        <div style={{ flex: '0 0 38%', display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 280 }}>
          {/* Order type toggle */}
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #f3f4f6', display: 'flex', gap: 6, flexShrink: 0 }}>
            {(['dine', 'takeaway'] as const).map(t => (
              <button key={t} onClick={() => setOrderType(t)} style={{ flex: 1, padding: '7px 0', fontSize: 13, fontWeight: 600, color: orderType === t ? '#fff' : '#6b7280', background: orderType === t ? '#0ea5a0' : '#f4f6f8', border: 'none', borderRadius: 7, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.15s' }}>
                {t === 'dine' ? '🪑 Tại quán' : '🛍 Mang đi'}
              </button>
            ))}
          </div>

          {/* Order items */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
            {order.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#d1d5db' }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>🧋</div>
                <div style={{ fontSize: 13 }}>Chọn món từ menu bên trái</div>
              </div>
            ) : (
              <div style={{ display: 'grid', gap: 8 }}>
                {order.map(item => {
                  const toppingSum = item.toppings.reduce((s, t) => s + t.price, 0)
                  const lineTotal = (item.basePrice + toppingSum) * item.qty
                  return (
                    <div key={item.uid} style={{ background: '#f8fafc', borderRadius: 8, padding: '10px 12px', border: '1px solid #e5e7eb' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 600, fontSize: 13.5, color: '#0f1117', flex: 1 }}>{item.name}</span>
                        <button onClick={() => removeItem(item.uid)} style={{ color: '#ef4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, padding: 0, lineHeight: 1 }}>×</button>
                      </div>

                      {/* Size selector */}
                      {posProducts.find(p => p.id === item.productId)!.sizes.length > 1 && (
                        <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                          {posProducts.find(p => p.id === item.productId)!.sizes.map((s, idx) => (
                            <button key={s} onClick={() => changeSize(item.uid, idx)} style={{ padding: '2px 8px', fontSize: 11, fontWeight: item.sizeIdx === idx ? 700 : 400, color: item.sizeIdx === idx ? '#0ea5a0' : '#6b7280', background: item.sizeIdx === idx ? '#ccfbf1' : '#fff', border: '1px solid ' + (item.sizeIdx === idx ? '#5eead4' : '#e5e7eb'), borderRadius: 5, cursor: 'pointer', fontFamily: 'inherit' }}>
                              {s}
                            </button>
                          ))}
                          <span className="mono" style={{ fontSize: 11, color: '#6b7280', alignSelf: 'center', marginLeft: 4 }}>{fmt(item.basePrice)}</span>
                        </div>
                      )}

                      {/* Config tags */}
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 6 }}>
                        <button onClick={() => openConfig(item)} style={{ fontSize: 11, padding: '2px 8px', background: '#ede9fe', color: '#6d28d9', border: 'none', borderRadius: 5, cursor: 'pointer', fontFamily: 'inherit' }}>
                          🍬 {item.sugar}% · ❄ {item.ice}%{item.toppings.length > 0 ? ` · +${item.toppings.length} top` : ''}
                        </button>
                        {item.note && <span style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic' }}>"{item.note}"</span>}
                      </div>

                      {/* Qty + total */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 0, border: '1px solid #e5e7eb', borderRadius: 7, overflow: 'hidden' }}>
                          <button onClick={() => changeQty(item.uid, -1)} style={{ width: 28, height: 28, border: 'none', background: '#f4f6f8', cursor: 'pointer', fontSize: 16, color: '#374151', fontFamily: 'inherit' }}>−</button>
                          <span className="mono" style={{ width: 28, textAlign: 'center', fontSize: 14, fontWeight: 700 }}>{item.qty}</span>
                          <button onClick={() => changeQty(item.uid, +1)} style={{ width: 28, height: 28, border: 'none', background: '#f4f6f8', cursor: 'pointer', fontSize: 16, color: '#374151', fontFamily: 'inherit' }}>+</button>
                        </div>
                        <span className="mono" style={{ fontSize: 14, fontWeight: 700, color: '#0ea5a0' }}>{fmt(lineTotal)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Payment footer */}
          <div style={{ borderTop: '1px solid #e5e7eb', padding: '12px 14px', flexShrink: 0, background: '#fff' }}>
            {/* Voucher + member discount */}
            {(customer || voucherApplied) && (
              <div style={{ marginBottom: 10, padding: '8px 12px', background: '#ecfdf5', borderRadius: 7, fontSize: 12.5, color: '#065f46' }}>
                {customer && <div>👤 {customer.name} ({customer.type}) — giảm {(memberDiscount * 100).toFixed(0)}%</div>}
                {voucherApplied && <div>🎟 Voucher Happy Hour — giảm 15%</div>}
              </div>
            )}

            {/* Voucher input */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
              <input type="text" value={voucherCode} onChange={e => setVoucherCode(e.target.value)} placeholder="Mã voucher / khuyến mãi" style={{ flex: 1, fontSize: 12.5 }} />
              <button className="btn btn-secondary" style={{ fontSize: 12, padding: '6px 10px' }} onClick={() => { if (voucherCode.toLowerCase().includes('happy')) setVoucherApplied(true) }}>Áp dụng</button>
            </div>

            {/* Totals */}
            <div style={{ display: 'grid', gap: 4, marginBottom: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                <span>Tạm tính ({order.reduce((s, i) => s + i.qty, 0)} món)</span>
                <span className="mono">{fmt(subtotal)}</span>
              </div>
              {orderType === 'takeaway' && order.length > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#6b7280' }}>
                  <span>Ly nhựa mang đi</span>
                  <span className="mono">{fmt(order.length * 2000)}</span>
                </div>
              )}
              {discountAmt > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: '#10b981' }}>
                  <span>Giảm giá ({(totalDiscount * 100).toFixed(0)}%)</span>
                  <span className="mono">- {fmt(discountAmt)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16, color: '#0f1117', paddingTop: 6, borderTop: '1px solid #f3f4f6', marginTop: 4 }}>
                <span>Tổng thanh toán</span>
                <span className="mono" style={{ color: '#0ea5a0' }}>{fmt(total)}</span>
              </div>
            </div>

            {/* Payment method tabs */}
            <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
              {([['cash', '💵 Tiền mặt'], ['transfer', '📲 Chuyển khoản'], ['split', '⚡ Chia tách']] as const).map(([m, label]) => (
                <button key={m} onClick={() => setPayMethod(m)} style={{ flex: 1, padding: '6px 4px', fontSize: 11.5, fontWeight: payMethod === m ? 700 : 400, color: payMethod === m ? '#fff' : '#6b7280', background: payMethod === m ? '#0ea5a0' : '#f4f6f8', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.13s' }}>
                  {label}
                </button>
              ))}
            </div>

            {/* Payment detail */}
            {payMethod === 'cash' && (
              <div style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input type="number" value={cashInput} onChange={e => setCashInput(e.target.value)} placeholder="Tiền khách đưa" style={{ flex: 1, fontSize: 13 }} />
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {[50000, 100000, 200000, 500000].map(v => (
                    <button key={v} onClick={() => setCashInput(String(v))} style={{ padding: '4px 8px', fontSize: 11, background: '#f4f6f8', border: '1px solid #e5e7eb', borderRadius: 5, cursor: 'pointer', fontFamily: 'inherit' }}>{(v/1000).toFixed(0)}k</button>
                  ))}
                </div>
                {cashInput && Number(cashInput) >= total && (
                  <div style={{ marginTop: 8, padding: '6px 10px', background: '#ecfdf5', borderRadius: 6, fontSize: 13, color: '#065f46', fontWeight: 600 }}>
                    Tiền thối: <span className="mono">{fmt(cashChange)}</span>
                  </div>
                )}
              </div>
            )}

            {payMethod === 'transfer' && (
              <div style={{ marginBottom: 10, padding: '10px 12px', background: '#f0f9ff', borderRadius: 8, textAlign: 'center' }}>
                <div style={{ fontSize: 30, marginBottom: 6 }}>📲</div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#0f1117' }}>Quét QR chuyển khoản</div>
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>STK: 0123 4567 8901 — Nước Ngon</div>
                <div className="mono" style={{ fontSize: 16, fontWeight: 700, color: '#0ea5a0', marginTop: 6 }}>{fmt(total)}</div>
              </div>
            )}

            {payMethod === 'split' && (
              <div style={{ marginBottom: 10, display: 'grid', gap: 6 }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap', width: 80 }}>💵 Tiền mặt</span>
                  <input type="number" value={splitCash} onChange={e => setSplitCash(e.target.value)} placeholder="0" style={{ flex: 1, fontSize: 13 }} />
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: '#6b7280', whiteSpace: 'nowrap', width: 80 }}>📲 Chuyển khoản</span>
                  <input type="number" value={splitTransfer} onChange={e => setSplitTransfer(e.target.value)} placeholder="0" style={{ flex: 1, fontSize: 13 }} />
                </div>
                {splitCash && splitTransfer && (
                  <div style={{ fontSize: 12, color: Number(splitCash) + Number(splitTransfer) >= total ? '#10b981' : '#ef4444', fontWeight: 600 }}>
                    Tổng nhận: {fmt(Number(splitCash) + Number(splitTransfer))} / {fmt(total)}
                    {Number(splitCash) + Number(splitTransfer) >= total && ' ✓'}
                  </div>
                )}
              </div>
            )}

            {/* Action buttons */}
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-secondary" style={{ flex: 0, fontSize: 12, padding: '8px 10px', color: '#ef4444' }} onClick={() => setOrder([])}>Hủy</button>
              <button className="btn btn-secondary" style={{ flex: 1, fontSize: 12, justifyContent: 'center' }} onClick={saveTemp} disabled={order.length === 0}>Lưu tạm</button>
              <button
                className="btn btn-primary"
                style={{ flex: 2, justifyContent: 'center', fontSize: 13, fontWeight: 700, opacity: order.length === 0 ? 0.5 : 1 }}
                onClick={checkout}
                disabled={order.length === 0}
              >
                Thanh toán & In HD
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Config modal (sugar/ice/topping) */}
      {configModal && (() => {
        const item = order.find(i => i.uid === configModal.uid)
        if (!item) return null
        return (
          <div className="modal-backdrop">
            <div className="modal-box" style={{ maxWidth: 400 }}>
              <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>Tuỳ chỉnh: {item.name}</div>
              <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 16 }}>Chọn đường, đá và topping</div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 6 }}>🍬 Đường ({configModal.sugar}%)</div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {sugarOpts.map(v => (
                    <button key={v} onClick={() => setConfigModal(m => m ? { ...m, sugar: v } : m)} style={{ flex: 1, padding: '6px 0', fontSize: 12, fontWeight: configModal.sugar === v ? 700 : 400, color: configModal.sugar === v ? '#fff' : '#374151', background: configModal.sugar === v ? '#0ea5a0' : '#f4f6f8', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {v}%
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 6 }}>❄ Đá ({configModal.ice}%)</div>
                <div style={{ display: 'flex', gap: 5 }}>
                  {iceOpts.map(v => (
                    <button key={v} onClick={() => setConfigModal(m => m ? { ...m, ice: v } : m)} style={{ flex: 1, padding: '6px 0', fontSize: 12, fontWeight: configModal.ice === v ? 700 : 400, color: configModal.ice === v ? '#fff' : '#374151', background: configModal.ice === v ? '#6366f1' : '#f4f6f8', border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {v}%
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#6b7280', marginBottom: 6 }}>Topping (chọn nhiều)</div>
                <div style={{ display: 'grid', gap: 6 }}>
                  {toppings.filter(t => t.active).map(t => {
                    const checked = configModal.toppingIds.includes(t.id)
                    return (
                      <label key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', border: `1.5px solid ${checked ? '#0ea5a0' : '#e5e7eb'}`, borderRadius: 7, cursor: 'pointer', background: checked ? '#ecfdf5' : '#fff' }}>
                        <input type="checkbox" checked={checked} style={{ accentColor: '#0ea5a0' }} onChange={() => setConfigModal(m => m ? { ...m, toppingIds: checked ? m.toppingIds.filter(id => id !== t.id) : [...m.toppingIds, t.id] } : m)} />
                        <span style={{ flex: 1, fontSize: 13 }}>{t.name}</span>
                        <span className="mono" style={{ fontSize: 12, color: '#0ea5a0' }}>+{fmt(t.price)}</span>
                      </label>
                    )
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setConfigModal(null)}>Hủy</button>
                <button className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} onClick={applyConfig}>Áp dụng</button>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Success modal */}
      {successModal && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ maxWidth: 340, textAlign: 'center' }}>
            <div style={{ fontSize: 48, marginBottom: 10 }}>✅</div>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>Thanh toán thành công!</div>
            <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
              Hóa đơn đã được ghi nhận và tồn kho chi nhánh đã được cập nhật.
            </div>
            <div style={{ background: '#f8fafc', borderRadius: 8, padding: '12px 16px', marginBottom: 20, textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: '#6b7280' }}>Chi nhánh</span>
                <span style={{ fontWeight: 500 }}>{retailBranches.find(s => s.id === selectedBranch)?.name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                <span style={{ color: '#6b7280' }}>Phương thức</span>
                <span style={{ fontWeight: 500 }}>{payMethod === 'cash' ? 'Tiền mặt' : payMethod === 'transfer' ? 'Chuyển khoản' : 'Chia tách'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, paddingTop: 8, borderTop: '1px solid #e5e7eb', marginTop: 8 }}>
                <span>Tổng thu</span>
                <span className="mono" style={{ color: '#0ea5a0' }}>{fmt(total)}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setSuccessModal(false)}>🖨 In HĐ</button>
              <button className="btn btn-primary" style={{ flex: 1, justifyContent: 'center' }} onClick={() => setSuccessModal(false)}>Đơn mới</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
