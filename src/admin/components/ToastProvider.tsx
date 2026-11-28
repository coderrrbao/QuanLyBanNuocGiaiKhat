'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

export type ToastKind = 'success' | 'error' | 'info'

type Toast = {
  id: number
  message: string
  kind: ToastKind
}

type ShowToast = (message: string, kind?: ToastKind) => void

const ToastContext = createContext<ShowToast | null>(null)
const TOAST_DURATION_MS = 4_000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismissToast = useCallback((id: number) => {
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
    setToasts(current => current.filter(toast => toast.id !== id))
  }, [])

  const showToast = useCallback<ShowToast>((message, kind = 'success') => {
    const id = ++nextId.current
    setToasts(current => [...current, { id, message, kind }])
    const timer = setTimeout(() => {
      timers.current.delete(id)
      setToasts(current => current.filter(toast => toast.id !== id))
    }, TOAST_DURATION_MS)
    timers.current.set(id, timer)
  }, [])

  useEffect(() => () => {
    timers.current.forEach(clearTimeout)
    timers.current.clear()
  }, [])

  useEffect(() => {
    const fieldSelector = 'input, select, textarea'

    const getFieldLabel = (field: HTMLElement) => {
      const explicitLabel = field.getAttribute('aria-label')
        || (field.id ? document.querySelector(`label[for="${CSS.escape(field.id)}"]`)?.textContent : '')
        || field.closest('label')?.textContent
        || field.getAttribute('placeholder')
        || field.getAttribute('name')
        || 'Trường nhập'
      return explicitLabel.replace(/\s+/g, ' ').trim()
    }

    const applyFieldValidation = (field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement) => {
      field.setCustomValidity('')
      const value = typeof field.value === 'string' ? field.value.trim() : ''
      if (field.disabled) return ''

      const label = getFieldLabel(field)
      const isRequired = field.hasAttribute('required') || (label.includes('*') && !/không bắt buộc|không đổi|nếu chưa/i.test(label))
      if (isRequired && !value) return `Vui lòng nhập ${label.replace(/\*+$/, '').trim()}.`

      if (value && field instanceof HTMLInputElement) {
        if (field.type === 'email' || /email|e-mail/i.test(label)) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Địa chỉ email không đúng định dạng.'
        }

        if (/số điện thoại|sđt|điện thoại|phone/i.test(label) || field.inputMode === 'tel') {
          if (!/^0\d{9,10}$/.test(value)) return 'Số điện thoại phải gồm 10 hoặc 11 chữ số và bắt đầu bằng số 0.'
        }

        if (/mã pin|pin/i.test(label)) {
          if (!/^\d+$/.test(value)) return 'Chỉ được nhập chữ số.'
          if (/mã pin|pin/i.test(label) && value.length < 4) return 'Mã PIN phải có ít nhất 4 chữ số.'
          if (/mã pin|pin/i.test(label) && value.length > 8) return 'Mã PIN không được quá 8 chữ số.'
        }

        if (/tài khoản|username|tên đăng nhập/i.test(label) && !/^[A-Za-z0-9._-]+$/.test(value)) {
          return 'Tên đăng nhập chỉ được dùng chữ cái, số, dấu . _ hoặc -.'
        }

        if (field.type === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Ngày không đúng định dạng.'
      }

      if (!field.checkValidity()) {
        if (field.validity.rangeUnderflow && field instanceof HTMLInputElement) return `Giá trị không được nhỏ hơn ${field.min}.`
        if (field.validity.rangeOverflow && field instanceof HTMLInputElement) return `Giá trị không được lớn hơn ${field.max}.`
        if (field.validity.stepMismatch) return 'Giá trị không đúng bước số đã quy định.'
        if (field.validity.badInput) return 'Giá trị nhập không đúng định dạng.'
        if (field.validity.tooLong && (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return `Nội dung không được vượt quá ${field.maxLength} ký tự.`
        if (field.validity.tooShort && (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return `Nội dung nhập quá ngắn (tối thiểu ${field.minLength} ký tự).`
        if (field.validity.typeMismatch) return 'Giá trị nhập không đúng định dạng.'
      }
      return ''
    }

    const reportField = (
      field: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
      notify: boolean,
    ) => {
      const message = applyFieldValidation(field)
      field.classList.toggle('field-validation-error', Boolean(message))
      field.setAttribute('aria-invalid', message ? 'true' : 'false')
      if (message && notify) showToast(message, 'error')
      return message
    }

    const onInvalid = (event: Event) => {
      const field = event.target as HTMLElement
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return
      event.preventDefault()
      reportField(field, true)
    }

    const onBlur = (event: FocusEvent) => {
      const field = event.target as HTMLElement
      if (field.matches(fieldSelector)) reportField(field as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement, true)
    }

    const onInputOrChange = (event: Event) => {
      const field = event.target as HTMLElement
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return
      if (field.classList.contains('field-validation-error') || field.validity?.customError) {
        reportField(field, false)
      }
    }

    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement
      const fields = Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(fieldSelector))
      for (const field of fields) {
        const message = reportField(field, false)
        if (message) {
          event.preventDefault()
          showToast(message, 'error')
          field.focus()
          break
        }
      }
    }

    document.addEventListener('invalid', onInvalid, true)
    document.addEventListener('focusout', onBlur, true)
    document.addEventListener('input', onInputOrChange, true)
    document.addEventListener('change', onInputOrChange, true)
    document.addEventListener('submit', onSubmit, true)

    return () => {
      document.removeEventListener('invalid', onInvalid, true)
      document.removeEventListener('focusout', onBlur, true)
      document.removeEventListener('input', onInputOrChange, true)
      document.removeEventListener('change', onInputOrChange, true)
      document.removeEventListener('submit', onSubmit, true)
    }
  }, [showToast])

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="toast-viewport" aria-label="Thông báo">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`toast toast-${toast.kind}`}
            role={toast.kind === 'error' ? 'alert' : 'status'}
          >
            <span className="toast-icon" aria-hidden="true">
              {toast.kind === 'success' ? '✓' : toast.kind === 'error' ? '!' : 'i'}
            </span>
            <p>{toast.message}</p>
            <button
              type="button"
              className="toast-dismiss"
              aria-label="Đóng thông báo"
              onClick={() => dismissToast(toast.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const showToast = useContext(ToastContext)
  if (!showToast) {
    throw new Error('useToast must be used within ToastProvider.')
  }
  return showToast
}
