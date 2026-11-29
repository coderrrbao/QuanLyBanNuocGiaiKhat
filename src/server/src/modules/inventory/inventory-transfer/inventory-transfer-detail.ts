export class InventoryTransferDetail {
  transfer_detail_id!: number;
  transfer_id!: number;
  batch_id!: number;
  quantity!: number | string;
  created_at!: Date | string;
}
