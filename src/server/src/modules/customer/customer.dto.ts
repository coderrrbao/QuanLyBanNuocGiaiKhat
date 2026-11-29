import { Transform, Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { VIETNAMESE_MOBILE_PHONE_PATTERN } from '../../common/validation-patterns.js';

export class PosCustomerLookupDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_MOBILE_PHONE_PATTERN)
  phoneNumber!: string;
}

export class CreateCustomerDto extends PosCustomerLookupDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  customerCode!: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string | null;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tierId?: number | null;
}

export class UpdateCustomerDto {
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string | null;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  tierId?: number | null;
}
