import { authStore } from '../auth-store'
export { ADMIN_TOKEN_KEY } from '../auth-store'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly data: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function notifyBackendError(message: string, data: unknown) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent('app:api-error', {
    detail: { message, data },
  }))
}

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api'

export function setAdminToken(token: string) {
  authStore.setToken(token)
}

export function clearAdminToken() {
  authStore.clearToken()
}

function getErrorMessage(data: unknown, fallback: string) {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = data.message
    if (typeof message === 'string' && message.length > 0) return message
    if (Array.isArray(message)) return message.map(String).join('; ')
  }
  if (typeof data === 'object' && data !== null && 'details' in data) {
    const details = data.details
    if (Array.isArray(details)) {
      const messages = details
        .map(detail => typeof detail === 'object' && detail !== null && 'message' in detail
          ? String(detail.message)
          : '')
        .filter(Boolean)
      if (messages.length > 0) return messages.join('; ')
    }
  }

  return fallback
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const endpoint = path.replace(/^\/+/, '')
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')

  if (typeof window !== 'undefined' && !headers.has('Authorization')) {
    const token = authStore.getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }

  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/${endpoint}`, {
      ...init,
      headers,
      cache: init.cache ?? 'no-store',
    })
  } catch {
    const message = 'Không thể kết nối máy chủ. Vui lòng kiểm tra API đang chạy và thử lại.'
    notifyBackendError(message, null)
    throw new ApiError(message, 0, null)
  }
  const responseText = await response.text()
  const contentType = response.headers.get('content-type') ?? ''
  const data: unknown = responseText
    ? contentType.includes('application/json')
      ? JSON.parse(responseText)
      : responseText
    : undefined

  if (!response.ok) {
    const message = getErrorMessage(data, response.statusText || 'Yêu cầu API thất bại.')
    notifyBackendError(message, data)
    throw new ApiError(message, response.status, data)
  }

  return data as T
}
