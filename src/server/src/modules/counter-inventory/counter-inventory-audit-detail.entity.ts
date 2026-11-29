export class CounterInventoryAuditDetailEntity {
  detail_id!: number;
  ticket_id!: number;
  counter_id!: number;
  item_name_snapshot!: string;
  item_unit_snapshot!: string;
  book_quantity!: number | string;
  physical_quantity!: number | string | null;
  difference_quantity!: number | string | null;
  created_at!: Date | string;
}
