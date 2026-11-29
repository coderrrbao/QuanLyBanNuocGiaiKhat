import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { VIETNAMESE_CONTACT_PHONE_PATTERN } from '../../common/validation-patterns.js';

const timePattern = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

export class CreateBranchDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  branchCode!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(5)
  address!: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_CONTACT_PHONE_PATTERN)
  phoneNumber?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  defaultInitialBalance = 0;

  @IsString()
  @Matches(timePattern)
  openingTime = '07:00:00';

  @IsString()
  @Matches(timePattern)
  closingTime = '22:00:00';

  @IsBoolean()
  isCentralHub = false;

  @IsBoolean()
  isActive = true;
}

export class UpdateBranchDto {
  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  branchCode?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(2)
  @MaxLength(255)
  name?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(5)
  address?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_CONTACT_PHONE_PATTERN)
  phoneNumber?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  defaultInitialBalance?: number;

  @IsOptional()
  @IsString()
  @Matches(timePattern)
  openingTime?: string;

  @IsOptional()
  @IsString()
  @Matches(timePattern)
  closingTime?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isCentralHub?: boolean;
}
