import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  Matches,
  Min,
} from 'class-validator';

export class CreateImportBatchDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  batchId?: number;

  @IsIn(['INGREDIENT', 'PRODUCT'])
  itemType!: 'INGREDIENT' | 'PRODUCT';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ingredientId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  quantity!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  unitCost!: number;

  @IsOptional()
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  importDate?: string;

  @IsOptional()
  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  manufacturedDate?: string | null;

  @IsDateString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  expiryDate!: string;
}
