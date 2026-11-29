export class InventoryAuditDetail {
  detail_id!: number;
  ticket_id!: number;
  batch_id!: number;
  book_quantity!: number | string;
  physical_quantity!: number | string | null;
  difference_quantity!: number | string | null;
  created_at!: Date | string;
}
