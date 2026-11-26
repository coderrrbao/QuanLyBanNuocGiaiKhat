const simulatedDelay = 180

export type ListQuery = {
  search?: string
  page?: number
  limit?: number
}

export type ListResult<T> = {
  status: 'success'
  total: number
  data: T[]
  pagination: {
    page: number
    limit: number
    totalPages: number
  }
}

type Searchable = Record<string, unknown>

function waitForApi() {
  return new Promise(resolve => setTimeout(resolve, simulatedDelay))
}

function matchesSearch(item: Searchable, search?: string) {
  const term = search?.trim().toLocaleLowerCase('vi')
  if (!term) return true

  return Object.values(item).some(value => {
    if (typeof value !== 'string' && typeof value !== 'number') return false
    return String(value).toLocaleLowerCase('vi').includes(term)
  })
}

export async function findAllMock<T>(
  rows: T[],
  query: ListQuery = {},
  matches: (row: T) => boolean = () => true,
): Promise<ListResult<T>> {
  await waitForApi()

  const page = query.page ?? 1
  const limit = query.limit ?? 20
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page phải là số nguyên dương.')
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new RangeError('limit phải là số nguyên từ 1 đến 100.')
  }

  const filtered = rows.filter(row => matches(row) && matchesSearch(row as Searchable, query.search))
  const start = (page - 1) * limit

  return {
    status: 'success',
    total: filtered.length,
    data: structuredClone(filtered.slice(start, start + limit)),
    pagination: {
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit),
    },
  }
}

export async function findMockById<T extends { id: number }>(rows: T[], id: number) {
  await waitForApi()
  const record = rows.find(row => row.id === id)
  if (!record) throw new Error(`Không tìm thấy dữ liệu có id '${id}'.`)
  return structuredClone(record)
}

export async function cloneMockData<T>(data: T): Promise<T> {
  await waitForApi()
  return structuredClone(data)
}

export function createMockCollection<T extends { id: number }>(seed: T[]) {
  let rows = structuredClone(seed)
  let nextId = rows.reduce((max, row) => Math.max(max, row.id), 0) + 1

  return {
    findAll(query: ListQuery = {}, matches: (row: T) => boolean = () => true) {
      return findAllMock(rows, query, matches)
    },

    findById(id: number) {
      return findMockById(rows, id)
    },

    async findByField<K extends keyof T>(field: K, value: T[K]): Promise<T> {
      await waitForApi()
      const record = rows.find(row => row[field] === value)
      if (!record) throw new Error(`Không tìm thấy dữ liệu có ${String(field)} '${String(value)}'.`)
      return structuredClone(record)
    },

    async create(input: Omit<T, 'id'>): Promise<T> {
      await waitForApi()
      const id = nextId++
      const created = { ...structuredClone(input), id } as T
      rows = [...rows, created]
      return structuredClone(created)
    },

    async update(id: number, patch: Partial<Omit<T, 'id'>>): Promise<T> {
      await waitForApi()
      const index = rows.findIndex(row => row.id === id)
      if (index < 0) throw new Error(`Không tìm thấy dữ liệu có id '${id}'.`)
      if (Object.keys(patch).length === 0) throw new Error('Dữ liệu cập nhật không được để trống.')

      const updated = { ...rows[index], ...structuredClone(patch), id } as T
      rows = rows.map((row, rowIndex) => rowIndex === index ? updated : row)
      return structuredClone(updated)
    },

    async updateByField<K extends keyof T>(field: K, value: T[K], patch: Partial<Omit<T, 'id'>>): Promise<T> {
      const record = await this.findByField(field, value)
      return this.update(record.id, patch)
    },

    async delete(id: number) {
      await waitForApi()
      const exists = rows.some(row => row.id === id)
      if (!exists) throw new Error(`Không tìm thấy dữ liệu có id '${id}'.`)
      rows = rows.filter(row => row.id !== id)
      return { status: 'success' as const, message: `Đã xóa dữ liệu '${id}'.` }
    },

    async deleteByField<K extends keyof T>(field: K, value: T[K]) {
      const record = await this.findByField(field, value)
      return this.delete(record.id)
    },
  }
}
