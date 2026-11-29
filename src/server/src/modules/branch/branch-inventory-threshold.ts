export class BranchInventoryThreshold {
  threshold_id!: number;
  branch_id!: number;
  item_type!: 'INGREDIENT' | 'PRODUCT';
  ingredient_id!: number | null;
  product_id!: number | null;
  min_threshold!: number | string;
  max_threshold!: number | string | null;
  created_at!: Date | string;
  updated_at!: Date | string;
}
