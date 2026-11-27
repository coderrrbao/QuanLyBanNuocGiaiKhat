import { posAuthStore } from '../auth-store'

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

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3000/api'
export const POS_BRANCH_CODE = process.env.NEXT_PUBLIC_BRANCH_CODE?.trim().toUpperCase() ?? ''

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!POS_BRANCH_CODE) {
    throw new Error('Chưa cấu hình NEXT_PUBLIC_BRANCH_CODE cho máy POS.')
  }

  const endpoint = path.replace(/^\/+/, '')
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  headers.set('X-Branch-Code', POS_BRANCH_CODE)
  if (typeof window !== 'undefined' && !headers.has('Authorization')) {
    const token = posAuthStore.getToken()
    if (token) headers.set('Authorization', `Bearer ${token}`)
  }
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/${endpoint}`, {
    ...init,
    headers,
    cache: init.cache ?? 'no-store',
  })
  const responseText = await response.text()
  const contentType = response.headers.get('content-type') ?? ''
  const data: unknown = responseText
    ? contentType.includes('application/json')
      ? JSON.parse(responseText)
      : responseText
    : undefined

  if (!response.ok) {
    throw new ApiError(
      typeof data === 'object' && data !== null && 'message' in data && typeof data.message === 'string'
        ? data.message
        : response.statusText || 'Yêu cầu API thất bại.',
      response.status,
      data,
    )
  }

  return data as T
}
