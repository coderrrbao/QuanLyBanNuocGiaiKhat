import { alerts } from '../../data/mockData'
import { findAllMock, type ListQuery } from './common'

export const alert = {
  findAll(query: ListQuery & { type?: string } = {}) {
    return findAllMock(alerts, query, row =>
      !query.type || row.type === query.type,
    )
  },
}
