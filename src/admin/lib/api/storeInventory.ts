import { inventory } from './inventory'
import type { InventoryItemType } from './inventory'

export const storeInventory = {
  findAll(branchId: number, itemType?: InventoryItemType) {
    return inventory.findStock(branchId, itemType)
  },

  findBatches(branchId: number, itemType?: InventoryItemType) {
    return inventory.findBatches(branchId, itemType)
  },
}
