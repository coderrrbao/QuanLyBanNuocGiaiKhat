import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsArray,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidateIf,
  ValidateNested,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { VIETNAMESE_CONTACT_PHONE_PATTERN } from '../../common/validation-patterns.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const trimEmail = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() === ''
    ? null
    : typeof value === 'string'
      ? value.trim()
      : value;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

@ValidatorConstraint({ name: 'supplierItemTarget', async: false })
class SupplierItemTargetConstraint implements ValidatorConstraintInterface {
  validate(itemType: unknown, args: ValidationArguments): boolean {
    const item = args.object as SupplierItemInputDto;
    return itemType === 'INGREDIENT'
      ? Number.isInteger(item.ingredientId) && Number(item.ingredientId) > 0 && item.productId == null
      : itemType === 'PRODUCT'
        ? Number.isInteger(item.productId) && Number(item.productId) > 0 && item.ingredientId == null
        : false;
  }

  defaultMessage(): string {
    return 'Mỗi mặt hàng phải liên kết đúng một nguyên liệu hoặc sản phẩm.';
  }
}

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
  @Matches(VIETNAMESE_CONTACT_PHONE_PATTERN)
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
  @Matches(VIETNAMESE_CONTACT_PHONE_PATTERN)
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

export class SupplierItemInputDto {
  @IsIn(['INGREDIENT', 'PRODUCT'])
  @Validate(SupplierItemTargetConstraint)
  itemType!: 'INGREDIENT' | 'PRODUCT';

  @ValidateIf(input => input.itemType === 'INGREDIENT')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ingredientId?: number | null;

  @ValidateIf(input => input.itemType === 'PRODUCT')
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unitCost!: number;
}

export class CreateSupplierWithItemsDto extends CreateSupplierDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SupplierItemInputDto)
  items!: SupplierItemInputDto[];
}

export class UpdateSupplierWithItemsDto extends CreateSupplierDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SupplierItemInputDto)
  items!: SupplierItemInputDto[];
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
  @Matches(datePattern)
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
  @Matches(datePattern)
  effectiveDate?: string;
}
