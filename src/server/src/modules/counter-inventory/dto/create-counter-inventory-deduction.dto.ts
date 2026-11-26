import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, Min } from 'class-validator';

export class CreateCounterInventoryDeductionDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId!: number;

  @IsIn(['INGREDIENT', 'PRODUCT'])
  itemType!: 'INGREDIENT' | 'PRODUCT';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  itemId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  quantity!: number;
}
