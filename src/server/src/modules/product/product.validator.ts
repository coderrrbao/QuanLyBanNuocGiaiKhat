import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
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

export class CreateProductRequest {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  productCode!: string;

  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price!: number;

  @IsIn(['packaged', 'processed'])
  type!: 'packaged' | 'processed';

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  volume?: number | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  unit?: string;

  @IsOptional()
  @IsIn(['active', 'hidden'])
  processingStatus?: 'active' | 'hidden';
}

export class UpdateProductRequest {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsIn(['packaged', 'processed'])
  type?: 'packaged' | 'processed';

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  volume?: number | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  unit?: string;

  @IsOptional()
  @IsIn(['active', 'hidden'])
  processingStatus?: 'active' | 'hidden';
}

export class CreateSemiProductRequest {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  semiProductCode!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  semiProductName!: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  outputUnit!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  batchStandardOutput!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  shelfLifeHours!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  prepTimeMinutes?: number;

  @IsOptional()
  @IsString()
  storageGuide?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  standardCostPerUnit?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateSemiProductRequest {
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  semiProductCode?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  semiProductName?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(20)
  outputUnit?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  batchStandardOutput?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  shelfLifeHours?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  prepTimeMinutes?: number;

  @IsOptional()
  @IsString()
  storageGuide?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  standardCostPerUnit?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateRecipeRequest {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  recipeCode!: string;

  @IsIn(['PRODUCT', 'semiProduct'])
  targetType!: 'PRODUCT' | 'semiProduct';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  semiProductId?: number | null;

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateRecipeRequest {
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  recipeCode?: string;

  @IsOptional()
  @IsIn(['PRODUCT', 'semiProduct'])
  targetType?: 'PRODUCT' | 'semiProduct';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  semiProductId?: number | null;

  @IsOptional()
  @IsString()
  note?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateRecipeDetailRequest {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  recipeId!: number;

  @IsIn(['INGREDIENT', 'semiProduct'])
  componentType!: 'INGREDIENT' | 'semiProduct';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ingredientId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  componentSemiProductId?: number | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0.0001)
  quantity!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  lossPercentage?: number;

  @IsOptional()
  @IsBoolean()
  isOptional?: boolean;
}

export class UpdateRecipeDetailRequest {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  recipeId?: number;

  @IsOptional()
  @IsIn(['INGREDIENT', 'semiProduct'])
  componentType?: 'INGREDIENT' | 'semiProduct';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  ingredientId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  componentSemiProductId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.0001)
  quantity?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  lossPercentage?: number;

  @IsOptional()
  @IsBoolean()
  isOptional?: boolean;
}

export class CreateProductSizeRequest {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId!: number;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  sizeName!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  sizeCode!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  extraPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ingredientPercentage?: number;
}

export class UpdateProductSizeRequest {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  sizeName?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  sizeCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  extraPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  ingredientPercentage?: number;
}

export class ProductAllowedToppingRequest {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  toppingId!: number;
}
