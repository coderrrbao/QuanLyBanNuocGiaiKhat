import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

type ToppingSource = {
  itemType?: string;
  semiProductId?: number | null;
  ingredientId?: number | null;
};

@ValidatorConstraint({ name: 'validToppingSource', async: false })
class ValidToppingSourceConstraint implements ValidatorConstraintInterface {
  validate(_value: unknown, args: ValidationArguments): boolean {
    const data = args.object as ToppingSource;
    return (data.itemType === 'semiProduct' && Boolean(data.semiProductId) && !data.ingredientId)
      || (data.itemType === 'INGREDIENT' && Boolean(data.ingredientId) && !data.semiProductId);
  }

  defaultMessage(): string {
    return 'Topping phải chọn đúng một nguồn trừ kho khớp với loại topping.';
  }
}

export class CreateToppingDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  toppingCode!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;

  @Validate(ValidToppingSourceConstraint)
  @IsIn(['semiProduct', 'INGREDIENT'])
  itemType!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  semiProductId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ingredientId?: number | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  standardQuantity!: number;

  @IsBoolean()
  isActive = true;
}

export class UpdateToppingDto {
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptional()
  @IsIn(['semiProduct', 'INGREDIENT'])
  itemType?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  semiProductId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ingredientId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  standardQuantity?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
