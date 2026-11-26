import type { Store } from '../../data/mockData'
import { apiRequest } from './client'
import type { ListQuery, ListResult } from './common'

type BranchRecord = {
  branchId: number
  branchCode: string
  branchName: string
  phoneNumber: string | null
  address: string
  openingTime: string
  closingTime: string
  defaultInitialBalance: number | string
  isCentralHub: boolean
  isActive: boolean
}

type BranchInput = {
  storeCode: string
  name: string
  type: Store['type']
  address: string
  phone: string
  status: Store['status']
}

function mapBranch(record: BranchRecord): Store {
  return {
    id: record.branchId,
    code: record.branchCode,
    name: record.branchName,
    type: record.isCentralHub ? 'warehouse' : 'retail',
    address: record.address,
    phone: record.phoneNumber ?? '',
    status: record.isActive ? 'active' : 'closed',
    openTime: record.openingTime?.slice(0, 5) ?? '',
    closeTime: record.closingTime?.slice(0, 5) ?? '',
    staffCount: 0,
    todayRevenue: 0,
    lowStockAlerts: 0,
    initialCash: Number(record.defaultInitialBalance),
    priceTable: 'standard',
    staff: [],
    minStockOverrides: [],
  }
}

function toBranchPayload(input: Partial<BranchInput>) {
  return {
    ...(input.storeCode !== undefined && { branchCode: input.storeCode }),
    ...(input.name !== undefined && { name: input.name }),
    ...(input.type !== undefined && { isCentralHub: input.type === 'warehouse' }),
    ...(input.address !== undefined && { address: input.address }),
    ...(input.phone !== undefined && { phoneNumber: input.phone || null }),
    ...(input.status !== undefined && { isActive: input.status === 'active' }),
  }
}

export const branch = {
  async findAll(query: ListQuery & { type?: string; status?: string } = {}): Promise<ListResult<Store>> {
    const records = await apiRequest<BranchRecord[]>('branch')
    const filtered = records.map(mapBranch).filter(row =>
      (!query.type || row.type === query.type)
      && (!query.status || row.status === query.status)
      && (!query.search || `${row.code} ${row.name} ${row.address}`.toLocaleLowerCase('vi').includes(query.search.toLocaleLowerCase('vi'))),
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

  async findByCode(code: string): Promise<Store> {
    return mapBranch(await apiRequest<BranchRecord>(`branch/${encodeURIComponent(code)}`))
  },

  async create(input: BranchInput): Promise<Store> {
    const record = await apiRequest<BranchRecord>('branch', {
      method: 'POST',
      body: JSON.stringify({
        ...toBranchPayload(input),
        defaultInitialBalance: 0,
        openingTime: '07:00:00',
        closingTime: '22:00:00',
      }),
    })
    return mapBranch(record)
  },

  async updateByCode(code: string, patch: Partial<BranchInput>): Promise<Store> {
    const record = await apiRequest<BranchRecord>(`branch/${encodeURIComponent(code)}`, {
      method: 'PUT',
      body: JSON.stringify(toBranchPayload(patch)),
    })
    return mapBranch(record)
  },

  deleteByCode(code: string) {
    return apiRequest<Pick<BranchRecord, 'branchId' | 'branchCode' | 'branchName' | 'isActive'> & { deletedAt: string }>(
      `branch/${encodeURIComponent(code)}`,
      { method: 'DELETE' },
    )
  },
}
