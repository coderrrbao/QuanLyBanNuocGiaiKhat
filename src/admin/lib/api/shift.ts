import { shifts } from '../../data/mockData'
import { createMockCollection, type ListQuery } from './common'

const collection = createMockCollection(shifts)

export const shift = {
  findAll(query: ListQuery & { storeId?: number; date?: string; status?: string } = {}) {
    return collection.findAll(query, row =>
      (query.storeId === undefined || row.storeId === query.storeId)
      && (!query.date || row.date === query.date)
      && (!query.status || row.status === query.status),
    )
  },
  findById(id: number) {
    return collection.findById(id)
  },
  create(input: Omit<(typeof shifts)[number], 'id'>) {
    return collection.create(input)
  },
  update(id: number, patch: Partial<Omit<(typeof shifts)[number], 'id'>>) {
    return collection.update(id, patch)
  },
  delete(id: number) {
    return collection.delete(id)
  },
}
