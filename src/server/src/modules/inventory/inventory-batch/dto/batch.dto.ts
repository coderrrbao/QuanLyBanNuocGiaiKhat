import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

export class InventoryStockQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number;

  @IsOptional()
  @IsIn(['INGREDIENT', 'PRODUCT'])
  itemType?: 'INGREDIENT' | 'PRODUCT';
}

export class InventoryBatchQueryDto extends InventoryStockQueryDto {
  @IsOptional()
  @IsIn(['active', 'expired', 'disposed', 'depleted'])
  processingStatus?: 'active' | 'expired' | 'disposed' | 'depleted';
}
