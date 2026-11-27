export const ADMIN_TOKEN_KEY = 'adminApiToken'

export type AdminIdentity = {
  roleCode: 'ADMIN' | 'MANAGER'
  branchId: number | null
  branchName: string | null
  employeeId: number | null
  displayName: string
}

function getTokenPayload(token: string): Record<string, unknown> | null {
  if (typeof window === 'undefined') return null

  const payloadSegment = token.split('.')[1]
  if (!payloadSegment) return null

  try {
    const base64 = payloadSegment
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(Math.ceil(payloadSegment.length / 4) * 4, '=')
    const binaryPayload = window.atob(base64)
    const bytes = Uint8Array.from(binaryPayload, character => character.charCodeAt(0))
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes))
    return typeof payload === 'object' && payload !== null
      ? payload as Record<string, unknown>
      : null
  } catch {
    return null
  }
}

function getTokenExpiration(token: string): number | null {
  const expiration = getTokenPayload(token)?.exp
  return typeof expiration === 'number' && Number.isFinite(expiration)
    ? expiration * 1000
    : null
}

export const authStore = {
  getToken(): string | null {
    if (typeof window === 'undefined') return null

    const token = window.sessionStorage.getItem(ADMIN_TOKEN_KEY)
    if (!token) return null

    const expiresAt = getTokenExpiration(token)
    if (expiresAt === null || expiresAt <= Date.now()) {
      this.clearToken()
      return null
    }

    return token
  },

  getIdentity(): AdminIdentity | null {
    const token = this.getToken()
    if (!token) return null

    const payload = getTokenPayload(token)
    if (!payload) return null
    const roleCode = payload?.roleCode
    if (roleCode !== 'ADMIN' && roleCode !== 'MANAGER') return null

    return {
      roleCode,
      branchId: typeof payload.branchId === 'number' ? payload.branchId : null,
      branchName: typeof payload.branchName === 'string' ? payload.branchName : null,
      employeeId: typeof payload.employeeId === 'number' ? payload.employeeId : null,
      displayName: typeof payload.displayName === 'string' ? payload.displayName : 'Admin',
    }
  },

  setToken(token: string): void {
    if (typeof window === 'undefined') return

    const expiresAt = getTokenExpiration(token)
    if (expiresAt === null || expiresAt <= Date.now()) {
      throw new Error('Mã xác thực không hợp lệ hoặc đã hết hạn.')
    }

    window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token)
  },

  clearToken(): void {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_TOKEN_KEY)
    }
  },
}
