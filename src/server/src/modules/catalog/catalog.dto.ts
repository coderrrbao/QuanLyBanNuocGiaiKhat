import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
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
const trimEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === ''
    ? null
    : typeof value === 'string'
      ? value.trim()
      : value;

export class CreateIngredientDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  ingredientCode!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  ingredientName!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  unit!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  defaultUnitCost?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  lossTolerancePercentage?: number;
}

export class UpdateIngredientDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  ingredientCode?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  ingredientName?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  unit?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  defaultUnitCost?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  lossTolerancePercentage?: number;
}

export class CreateSupplierDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  supplierCode!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  supplierName!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(20)
  phoneNumber?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  contactPerson?: string | null;

  @IsOptional()
  @Transform(trimEmail)
  @IsEmail()
  @MaxLength(100)
  email?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  bankAccountNumber?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  bankName?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  address?: string | null;
}

export class UpdateSupplierDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  supplierCode?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  supplierName?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(20)
  phoneNumber?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  contactPerson?: string | null;

  @IsOptional()
  @Transform(trimEmail)
  @IsEmail()
  @MaxLength(100)
  email?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  bankAccountNumber?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  bankName?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  address?: string | null;
}

export class CreateSupplierItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  supplierId!: number;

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
  @IsNumber()
  @Min(0)
  unitCost!: number;

  @IsOptional()
  @IsString()
  effectiveDate?: string;
}

export class UpdateSupplierItemDto {
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unitCost?: number;

  @IsOptional()
  @IsString()
  effectiveDate?: string;
}
