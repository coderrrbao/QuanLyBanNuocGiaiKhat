import { lossReports } from '../../data/mockData'
import { createMockCollection, type ListQuery } from './common'

const collection = createMockCollection(lossReports)

export const lossReport = {
  findAll(query: ListQuery & { date?: string; employee?: string } = {}) {
    return collection.findAll(query, row =>
      (!query.date || row.date === query.date)
      && (!query.employee || row.employee === query.employee),
    )
  },
  findById(id: number) {
    return collection.findById(id)
  },
  create(input: Omit<(typeof lossReports)[number], 'id'>) {
    return collection.create(input)
  },
  delete(id: number) {
    return collection.delete(id)
  },
}
