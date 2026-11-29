export class SemiProductBatchConsumption {
  consumption_id!: number;
  batch_id!: number;
  recipe_detail_id!: number | null;
  component_type!: 'INGREDIENT' | 'semiProduct';
  ingredient_id!: number | null;
  component_semi_product_id!: number | null;
  component_name_snapshot!: string;
  component_unit_snapshot!: string;
  counter_id!: number | null;
  source_semi_batch_id!: number | null;
  quantity!: number | string;
  unit_cost!: number | string;
  reversed_at!: Date | string | null;
  reversal_reason!: string | null;
  created_at!: Date | string;
}
