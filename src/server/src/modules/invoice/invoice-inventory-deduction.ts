export class InvoiceInventoryDeduction {
  deduction_id!: number;
  invoice_id!: number;
  counter_id!: number | null;
  semi_product_batch_id!: number | null;
  quantity!: number | string;
  reversed_at!: Date | string | null;
  created_at!: Date | string;
}
