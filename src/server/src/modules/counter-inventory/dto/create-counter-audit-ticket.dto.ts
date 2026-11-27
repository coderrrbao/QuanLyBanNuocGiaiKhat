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

export class CreateCounterAuditDetailDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  counterId!: number;

  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  physicalQuantity?: number | null;
}

export class CreateCounterAuditTicketDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId!: number;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(2000)
  note?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateCounterAuditDetailDto)
  details!: CreateCounterAuditDetailDto[];
}
