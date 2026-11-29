export class InventoryDisposalDetail {
  detail_id!: number;
  ticket_id!: number;
  batch_id!: number;
  counter_id!: number | null;
  quantity!: number | string;
  unit_cost!: number | string;
  created_at!: Date | string;
}
