import { posAuthStore, type PosEmployeeSession } from '../auth-store'
import { apiRequest } from './client'

export const employee = {
  async posLogin(pinCode: string) {
    if (!/^\d{4,8}$/.test(pinCode)) throw new RangeError('Mã PIN phải gồm 4 đến 8 chữ số.')
    const result = await apiRequest<{ token: string; employee: PosEmployeeSession }>('auth/pos/login', {
      method: 'POST',
      body: JSON.stringify({ pinCode }),
    })
    posAuthStore.setToken(result.token)
    posAuthStore.setSession({ employee: result.employee })
    return result.employee
  },
  getSession() {
    return posAuthStore.getSession()
  },
  logout() {
    posAuthStore.clear()
  },
}
