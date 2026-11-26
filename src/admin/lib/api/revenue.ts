import { revenueData, topProducts } from '../../data/mockData'
import { findAllMock, type ListQuery } from './common'

export const revenue = {
  findAll(query: ListQuery = {}) {
    return findAllMock(revenueData, query)
  },
  findTopProducts(query: ListQuery = {}) {
    return findAllMock(topProducts, query)
  },
}
