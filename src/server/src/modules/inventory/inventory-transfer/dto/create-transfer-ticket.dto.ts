import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateTransferDetailDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  batchId!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  quantity!: number;
}

export class CreateTransferTicketDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  fromBranchId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  toBranchId!: number;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(2000)
  note?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateTransferDetailDto)
  details!: CreateTransferDetailDto[];
}
