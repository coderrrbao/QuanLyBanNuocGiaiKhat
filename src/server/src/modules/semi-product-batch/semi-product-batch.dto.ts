import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateSemiProductBatchDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  semiProductId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99.99)
  batchCount!: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class UpdateSemiProductBatchDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(99.99)
  batchCount?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class UpdateSemiProductBatchRemainingDto {
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  remainingQuantity!: number;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason!: string;
}

export class DisposeSemiProductBatchDto {
  @IsIn(['CANCEL', 'WASTE'])
  disposition!: 'CANCEL' | 'WASTE';

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason!: string;
}

export class SemiProductBatchQueryDto {
  @IsOptional()
  @IsIn(['ACTIVE', 'DEPLETED', 'EXPIRED', 'DISPOSED'])
  status?: 'ACTIVE' | 'DEPLETED' | 'EXPIRED' | 'DISPOSED';
}
