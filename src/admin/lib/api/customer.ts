import { apiRequest } from './client'
import type { ListQuery, ListResult } from './common'

export type CustomerRecord = {
  id: number
  customerCode: string
  name: string
  phone: string
  gender: 'male' | 'female' | 'other' | null
  tierId: number | null
  totalSpent: number
  orders: number
  lastVisit: string
  type: string
}

export type CustomerInput = {
  customerCode?: string
  name: string
  phone: string
  gender?: CustomerRecord['gender']
  tierId?: number | null
}

type CustomerRow = {
  customerId: number
  customerCode: string
  phoneNumber: string
  fullName: string | null
  gender: CustomerRecord['gender']
  totalSpent: number | string
  orders: number | string
  lastVisit: string | null
  tierId: number | null
}

function formatLastVisit(value: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('vi-VN').format(date)
}

function mapCustomer(row: CustomerRow): CustomerRecord {
  return {
    id: row.customerId,
    customerCode: row.customerCode,
    name: row.fullName ?? '',
    phone: row.phoneNumber,
    gender: row.gender,
    tierId: row.tierId,
    totalSpent: Number(row.totalSpent ?? 0),
    orders: Number(row.orders ?? 0),
    lastVisit: formatLastVisit(row.lastVisit),
    type: row.tierId === null ? 'Regular' : 'VIP',
  }
}

function toPayload(input: Partial<CustomerInput>) {
  return {
    ...(input.customerCode !== undefined && { customerCode: input.customerCode }),
    ...(input.phone !== undefined && { phoneNumber: input.phone }),
    ...(input.name !== undefined && { fullName: input.name }),
    ...(input.gender !== undefined && { gender: input.gender }),
    ...(input.tierId !== undefined && { tierId: input.tierId }),
  }
}

export const customer = {
  async findAll(query: ListQuery & { type?: string } = {}): Promise<ListResult<CustomerRecord>> {
    const records = (await apiRequest<CustomerRow[]>('customer')).map(mapCustomer)
    const filtered = records.filter(row =>
      (!query.type || row.type === query.type)
      && (!query.search || `${row.name} ${row.phone} ${row.customerCode}`.toLocaleLowerCase('vi').includes(query.search.toLocaleLowerCase('vi'))),
    )
    const page = query.page ?? 1
    const limit = query.limit ?? 20
    const start = (page - 1) * limit
    return {
      status: 'success',
      total: filtered.length,
      data: filtered.slice(start, start + limit),
      pagination: { page, limit, totalPages: Math.ceil(filtered.length / limit) },
    }
  },

  async findById(id: number) {
    return mapCustomer(await apiRequest<CustomerRow>(`customer/id/${id}`))
  },

  async findByPhone(phone: string) {
    return mapCustomer(await apiRequest<CustomerRow>(`customer/${encodeURIComponent(phone)}`))
  },

  async create(input: CustomerInput) {
    const record = await apiRequest<CustomerRow>('customer', {
      method: 'POST',
      body: JSON.stringify(toPayload({
        ...input,
        customerCode: input.customerCode ?? `CUS-${Date.now()}`,
      })),
    })
    return mapCustomer(record)
  },

  async updateByPhone(phone: string, patch: Partial<CustomerInput>) {
    const record = await apiRequest<CustomerRow>(`customer/${encodeURIComponent(phone)}`, {
      method: 'PUT',
      body: JSON.stringify(toPayload(patch)),
    })
    return mapCustomer(record)
  },

  deleteByPhone(phone: string) {
    return apiRequest<Pick<CustomerRow, 'customerId' | 'customerCode' | 'phoneNumber'> & { deletedAt: string }>(
      `customer/${encodeURIComponent(phone)}`,
      { method: 'DELETE' },
    )
  },
}
