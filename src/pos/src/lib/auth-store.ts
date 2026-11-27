export type PosEmployeeSession = {
  employeeId: number
  employeeCode: string
  employeeName: string
  branchId: number
  branchCode: string
  branchName: string
  roleCode: string
  platform: 'POS'
  schedules: PosScheduleSession[]
}

export type PosScheduleSession = {
  scheduleId: number
  shiftName: string
  startTime: string
  endTime: string
}

export type PosShiftSession = {
  shiftId: number
  shiftCode: string
  branchId: number
  employeeId: number
  openTime: string
  initialBalance: number
  shiftStatus: 'open'
}

export type PosSession = {
  employee: PosEmployeeSession
  shift?: PosShiftSession
}

const POS_TOKEN_KEY = 'posApiToken'
const POS_SESSION_KEY = 'posSession'

type TokenPayload = {
  exp?: unknown
}

function getTokenExpiration(token: string): number | null {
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
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as TokenPayload
    return typeof payload.exp === 'number' && Number.isFinite(payload.exp)
      ? payload.exp * 1000
      : null
  } catch {
    return null
  }
}

export const posAuthStore = {
  getToken(): string | null {
    if (typeof window === 'undefined') return null

    const token = window.sessionStorage.getItem(POS_TOKEN_KEY)
    if (!token) return null

    const expiresAt = getTokenExpiration(token)
    if (expiresAt === null || expiresAt <= Date.now()) {
      this.clear()
      return null
    }

    return token
  },

  setToken(token: string): void {
    if (typeof window === 'undefined') return

    const expiresAt = getTokenExpiration(token)
    if (expiresAt === null || expiresAt <= Date.now()) {
      throw new Error('Mã xác thực không hợp lệ hoặc đã hết hạn.')
    }

    window.sessionStorage.setItem(POS_TOKEN_KEY, token)
  },

  getSession(): PosSession | null {
    if (typeof window === 'undefined' || !this.getToken()) return null

    const value = window.sessionStorage.getItem(POS_SESSION_KEY)
    if (!value) return null

    try {
      const session = JSON.parse(value) as PosSession
      if (!session.employee?.employeeId || !session.employee.branchId) return null
      return session
    } catch {
      return null
    }
  },

  setSession(session: PosSession): void {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(POS_SESSION_KEY, JSON.stringify(session))
    }
  },

  clear(): void {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(POS_TOKEN_KEY)
      window.sessionStorage.removeItem(POS_SESSION_KEY)
    }
  },
}
