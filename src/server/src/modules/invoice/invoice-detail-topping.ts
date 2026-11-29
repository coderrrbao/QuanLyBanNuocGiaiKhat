export class InvoiceDetailTopping {
  detail_topping_id!: number;
  detail_id!: number;
  topping_id!: number | null;
  topping_name_snapshot!: string;
  quantity!: number;
  unit_price!: number | string;
  subtotal!: number | string;
  created_at!: Date | string;
}
