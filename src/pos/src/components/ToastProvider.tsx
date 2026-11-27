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

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      <div className="pos-toast-viewport" aria-label="Thông báo">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`pos-toast pos-toast-${toast.kind}`}
            role={toast.kind === 'error' ? 'alert' : 'status'}
          >
            <span className="pos-toast-icon" aria-hidden="true">
              {toast.kind === 'success' ? '✓' : toast.kind === 'error' ? '!' : 'i'}
            </span>
            <p>{toast.message}</p>
            <button
              type="button"
              className="pos-toast-dismiss"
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
