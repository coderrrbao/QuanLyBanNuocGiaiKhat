import {
  alerts,
  customers,
  employees,
  ingredients,
  lossReports,
  posProducts,
  products,
  promotions,
  revenueData,
  schedule,
  shifts,
  shopInventory,
  storePrices,
  stores,
  suppliers,
  topProducts,
  toppings,
} from '../../data/mockData'
import { cloneMockData } from './common'

export async function getAdminMockData() {
  return cloneMockData({
    products,
    toppings,
    employees,
    shifts,
    revenueData,
    topProducts,
    ingredients,
    suppliers,
    promotions,
    customers,
    lossReports,
    alerts,
    schedule,
    stores,
    storePrices,
    shopInventory,
    posProducts,
  })
}
