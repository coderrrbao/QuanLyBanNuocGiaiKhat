import { useEffect, useState, type FormEvent } from 'react'
import { useToast } from '../components/ToastProvider'
import { ingredient as ingredientApi } from '../lib/api'
import type { IngredientInput, IngredientRecord } from '../lib/api/ingredient'

type IngredientForm = {
  ingredientCode: string
  ingredientName: string
  unit: string
  defaultUnitCost: string
  lossTolerancePercentage: string
}

const emptyForm: IngredientForm = {
  ingredientCode: '',
  ingredientName: '',
  unit: '',
  defaultUnitCost: '0',
  lossTolerancePercentage: '5',
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box' as const,
  padding: '9px 10px',
  border: '1px solid #d1d5db',
  borderRadius: 6,
  fontSize: 13,
}

function formatCost(value: number | string) {
  return `${Number(value).toLocaleString('vi-VN')}₫`
}

export default function Ingredients() {
  const showToast = useToast()
  const [ingredients, setIngredients] = useState<IngredientRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingIngredient, setEditingIngredient] = useState<IngredientRecord | null>(null)
  const [form, setForm] = useState<IngredientForm>(emptyForm)

  useEffect(() => {
    let active = true
    ingredientApi.findAll()
      .then(records => {
        if (active) {
          setIngredients(records)
          setError('')
        }
      })
      .catch(reason => {
        if (active) setError(reason instanceof Error ? reason.message : 'Không tải được danh sách nguyên liệu.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filteredIngredients = ingredients.filter(item => (
    `${item.ingredientCode} ${item.ingredientName} ${item.unit}`
      .toLocaleLowerCase('vi')
      .includes(search.trim().toLocaleLowerCase('vi'))
  ))

  const openCreate = () => {
    setEditingIngredient(null)
    setForm(emptyForm)
    setError('')
    setIsFormOpen(true)
  }

  const openEdit = (item: IngredientRecord) => {
    setEditingIngredient(item)
    setForm({
      ingredientCode: item.ingredientCode,
      ingredientName: item.ingredientName,
      unit: item.unit,
      defaultUnitCost: String(item.defaultUnitCost),
      lossTolerancePercentage: String(item.lossTolerancePercentage),
    })
    setError('')
    setIsFormOpen(true)
  }

  const saveIngredient = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const defaultUnitCost = Number(form.defaultUnitCost)
    const lossTolerancePercentage = Number(form.lossTolerancePercentage)
    if (!Number.isFinite(defaultUnitCost) || defaultUnitCost < 0) {
      setError('Giá vốn phải là số không âm.')
      return
    }
    if (!Number.isFinite(lossTolerancePercentage) || lossTolerancePercentage < 0 || lossTolerancePercentage > 100) {
      setError('Tỷ lệ hao hụt phải từ 0 đến 100%.')
      return
    }

    const input: IngredientInput = {
      ingredientCode: form.ingredientCode.trim(),
      ingredientName: form.ingredientName.trim(),
      unit: form.unit.trim(),
      defaultUnitCost,
      lossTolerancePercentage,
    }

    setSaving(true)
    setError('')
    try {
      const saved = editingIngredient
        ? await ingredientApi.update(editingIngredient.ingredientId, input)
        : await ingredientApi.create(input)
      setIngredients(current => editingIngredient
        ? current.map(item => item.ingredientId === saved.ingredientId ? saved : item)
        : [...current, saved].sort((a, b) => a.ingredientId - b.ingredientId))
      setEditingIngredient(null)
      setIsFormOpen(false)
      showToast(editingIngredient ? 'Đã cập nhật nguyên liệu.' : 'Đã thêm nguyên liệu.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không lưu được nguyên liệu.')
    } finally {
      setSaving(false)
    }
  }

  const deleteIngredient = async (item: IngredientRecord) => {
    if (!window.confirm(`Xóa nguyên liệu "${item.ingredientName}"?`)) return
    setError('')
    try {
      await ingredientApi.delete(item.ingredientId)
      setIngredients(current => current.filter(row => row.ingredientId !== item.ingredientId))
      showToast('Đã xóa nguyên liệu.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không xóa được nguyên liệu.')
    }
  }

  return (
    <div style={{ padding: '24px 32px', color: '#1f2937' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: '#111827' }}>Quản lý nguyên liệu</h1>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#6b7280' }}>Danh mục nguyên liệu dùng trong công thức và quản lý kho.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          style={{ border: 0, borderRadius: 7, padding: '9px 16px', background: '#059669', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
        >
          + Thêm nguyên liệu
        </button>
      </div>

      {error && <p role="alert" style={{ margin: '0 0 12px', color: '#b91c1c', fontSize: 13 }}>{error}</p>}

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: 12, marginBottom: 14, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
        <input
          type="search"
          aria-label="Tìm nguyên liệu"
          placeholder="Tìm theo mã, tên hoặc đơn vị..."
          value={search}
          onChange={event => setSearch(event.target.value)}
          style={{ ...inputStyle, width: 'min(100%, 340px)' }}
        />
        <span style={{ marginLeft: 'auto', color: '#64748b', fontSize: 12 }}>
          {filteredIngredients.length} / {ingredients.length} nguyên liệu
        </span>
      </div>

      <div style={{ overflowX: 'auto', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
        <table style={{ width: '100%', minWidth: 760, borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e5e7eb' }}>
              {['Mã nguyên liệu', 'Tên nguyên liệu', 'Đơn vị', 'Giá vốn mặc định', 'Hao hụt cho phép', 'Thao tác'].map(label => (
                <th key={label} scope="col" style={{ padding: '11px 14px', textAlign: label === 'Thao tác' ? 'right' : 'left', color: '#64748b', fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} role="status" style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>Đang tải nguyên liệu...</td></tr>}
            {!loading && filteredIngredients.length === 0 && (
              <tr><td colSpan={6} style={{ padding: 24, textAlign: 'center', color: '#64748b' }}>
                {search ? 'Không tìm thấy nguyên liệu phù hợp.' : 'Chưa có nguyên liệu nào.'}
              </td></tr>
            )}
            {!loading && filteredIngredients.map(item => (
              <tr key={item.ingredientId} style={{ borderBottom: '1px solid #f1f5f9' }}>
                <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 600 }}>{item.ingredientCode}</td>
                <td style={{ padding: '12px 14px', fontWeight: 600, color: '#111827' }}>{item.ingredientName}</td>
                <td style={{ padding: '12px 14px' }}>{item.unit}</td>
                <td style={{ padding: '12px 14px' }}>{formatCost(item.defaultUnitCost)}</td>
                <td style={{ padding: '12px 14px' }}>{Number(item.lossTolerancePercentage)}%</td>
                <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                  <button type="button" onClick={() => openEdit(item)} style={{ marginRight: 8, padding: '5px 10px', border: '1px solid #d1d5db', borderRadius: 5, background: '#fff', color: '#334155', cursor: 'pointer' }}>
                    Sửa
                  </button>
                  <button type="button" onClick={() => void deleteIngredient(item)} style={{ padding: '5px 10px', border: '1px solid #fecaca', borderRadius: 5, background: '#fff', color: '#b91c1c', cursor: 'pointer' }}>
                    Xóa
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isFormOpen && (
        <div role="presentation" style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15, 23, 42, 0.45)' }}>
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="ingredient-form-title"
            onSubmit={event => void saveIngredient(event)}
            style={{ width: 'min(100%, 520px)', maxHeight: '90vh', overflowY: 'auto', padding: 22, borderRadius: 10, background: '#fff', boxShadow: '0 20px 50px rgba(15, 23, 42, 0.2)' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <h2 id="ingredient-form-title" style={{ margin: 0, fontSize: 18, color: '#111827' }}>
                {editingIngredient ? 'Cập nhật nguyên liệu' : 'Thêm nguyên liệu'}
              </h2>
              <button type="button" aria-label="Đóng" onClick={() => setIsFormOpen(false)} style={{ border: 0, background: 'transparent', fontSize: 22, color: '#64748b', cursor: 'pointer' }}>×</button>
            </div>

            {error && <p role="alert" style={{ margin: '0 0 12px', color: '#b91c1c', fontSize: 13 }}>{error}</p>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Mã nguyên liệu
                <input required maxLength={50} value={form.ingredientCode} onChange={event => setForm(current => ({ ...current, ingredientCode: event.target.value }))} style={{ ...inputStyle, marginTop: 6 }} />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Đơn vị tính
                <input required maxLength={20} value={form.unit} onChange={event => setForm(current => ({ ...current, unit: event.target.value }))} placeholder="g, ml, cái..." style={{ ...inputStyle, marginTop: 6 }} />
              </label>
              <label style={{ gridColumn: '1 / -1', fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Tên nguyên liệu
                <input required maxLength={255} value={form.ingredientName} onChange={event => setForm(current => ({ ...current, ingredientName: event.target.value }))} style={{ ...inputStyle, marginTop: 6 }} />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Giá vốn mặc định (₫)
                <input required type="number" min="0" step="any" value={form.defaultUnitCost} onChange={event => setForm(current => ({ ...current, defaultUnitCost: event.target.value }))} style={{ ...inputStyle, marginTop: 6 }} />
              </label>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>
                Hao hụt cho phép (%)
                <input required type="number" min="0" max="100" step="any" value={form.lossTolerancePercentage} onChange={event => setForm(current => ({ ...current, lossTolerancePercentage: event.target.value }))} style={{ ...inputStyle, marginTop: 6 }} />
              </label>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 22 }}>
              <button type="button" onClick={() => setIsFormOpen(false)} disabled={saving} style={{ padding: '8px 14px', border: '1px solid #d1d5db', borderRadius: 6, background: '#fff', color: '#334155', cursor: 'pointer' }}>
                Hủy
              </button>
              <button type="submit" disabled={saving} style={{ padding: '8px 16px', border: 0, borderRadius: 6, background: saving ? '#94a3b8' : '#059669', color: '#fff', fontWeight: 600, cursor: saving ? 'wait' : 'pointer' }}>
                {saving ? 'Đang lưu...' : 'Lưu nguyên liệu'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
