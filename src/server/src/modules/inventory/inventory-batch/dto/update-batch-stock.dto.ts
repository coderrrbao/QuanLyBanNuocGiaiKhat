import { Type } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class UpdateBatchStockDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  physicalQuantity!: number;
}
