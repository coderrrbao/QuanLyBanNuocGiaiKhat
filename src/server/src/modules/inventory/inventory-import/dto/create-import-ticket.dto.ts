import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateImportBatchDto } from '../../inventory-batch/dto/create-batch.dto.js';

export class CreateImportTicketDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  supplierId?: number | null;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MaxLength(255)
  supplierName?: string | null;

  @IsOptional()
  @IsDateString()
  importTime?: string;

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateImportBatchDto)
  batches!: CreateImportBatchDto[];
}

