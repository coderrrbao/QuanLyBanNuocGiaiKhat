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
import { getFieldValidationMessage } from '../lib/validation'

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
    const onInvalid = (event: Event) => {
      const field = event.target
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return
      event.preventDefault()
      const message = getFieldValidationMessage(field)
      if (message) {
        field.classList.add('field-validation-error')
        field.setAttribute('aria-invalid', 'true')
        showToast(message, 'error')
      }
    }

    const onBlur = (event: FocusEvent) => {
      const field = event.target
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return
      const message = getFieldValidationMessage(field)
      if (message) {
        field.classList.add('field-validation-error')
        field.setAttribute('aria-invalid', 'true')
        showToast(message, 'error')
      } else {
        field.classList.remove('field-validation-error')
        field.removeAttribute('aria-invalid')
      }
    }

    const clearInvalidState = (event: Event) => {
      const field = event.target
      if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return
      field.classList.remove('field-validation-error')
      field.removeAttribute('aria-invalid')
    }

    document.addEventListener('invalid', onInvalid, true)
    document.addEventListener('focusout', onBlur, true)
    document.addEventListener('input', clearInvalidState, true)
    document.addEventListener('change', clearInvalidState, true)

    const onApiError = (event: Event) => {
      const customEvent = event as CustomEvent<{ message?: string; data?: unknown }>
      const message = typeof customEvent.detail?.message === 'string'
        ? customEvent.detail.message
        : 'Yêu cầu không thành công.'
      showToast(message, 'error')
    }

    window.addEventListener('app:api-error', onApiError)

    return () => {
      document.removeEventListener('invalid', onInvalid, true)
      document.removeEventListener('focusout', onBlur, true)
      document.removeEventListener('input', clearInvalidState, true)
      document.removeEventListener('change', clearInvalidState, true)
      window.removeEventListener('app:api-error', onApiError)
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
