export class InvoiceDetail {
  detail_id!: number;
  invoice_id!: number;
  product_id!: number | null;
  product_code!: string;
  product_name!: string;
  size_id!: number | null;
  size_name!: string;
  ice_percentage!: number;
  sugar_percentage!: number;
  extra_price!: number | string;
  unit_price!: number | string;
  quantity!: number;
  subtotal!: number | string;
  note!: string | null;
  created_at!: Date | string;
}
