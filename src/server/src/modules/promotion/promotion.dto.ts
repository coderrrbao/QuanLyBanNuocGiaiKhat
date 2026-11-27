import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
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

const datePattern = /^\d{4}-\d{2}-\d{2}$/;

type PromotionPeriod = {
  startDate?: string;
};

@ValidatorConstraint({ name: 'endDateAfterStartDate', async: false })
class EndDateAfterStartDateConstraint implements ValidatorConstraintInterface {
  validate(endDate: unknown, args: ValidationArguments): boolean {
    const { startDate } = args.object as PromotionPeriod;
    return (
      typeof endDate === 'string' &&
      typeof startDate === 'string' &&
      startDate <= endDate
    );
  }

  defaultMessage(): string {
    return 'Ngày bắt đầu không được lớn hơn ngày kết thúc.';
  }
}

export class CreatePromotionDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  promotionCode!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  promotionName!: string;

  @IsIn(['AUTO', 'VOUCHER'])
  promotionType = 'AUTO';

  @ValidateIf((data: CreatePromotionDto) => data.promotionType === 'VOUCHER')
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  voucherCode?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number | null;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  discountPercentage!: number;

  @IsString()
  @Matches(datePattern)
  startDate!: string;

  @IsString()
  @Matches(datePattern)
  @Validate(EndDateAfterStartDateConstraint)
  endDate!: string;
}

export class UpdatePromotionDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  promotionName?: string;

  @IsOptional()
  @IsIn(['AUTO', 'VOUCHER'])
  promotionType?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @MaxLength(50)
  voucherCode?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  categoryId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  discountPercentage?: number;

  @IsOptional()
  @IsString()
  @Matches(datePattern)
  startDate?: string;

  @IsOptional()
  @IsString()
  @Matches(datePattern)
  endDate?: string;
}

export class PosVoucherProductDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId!: number;
}

export class PosVoucherQueryDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId!: number;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => PosVoucherProductDto)
  items: PosVoucherProductDto[] = [];
}

export class PosVoucherValidationDto extends PosVoucherQueryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  voucherCode!: string;
}