import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
  Validate,
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { VIETNAMESE_MOBILE_PHONE_PATTERN } from '../../common/validation-patterns.js';

const pinPattern = /^\d{4,8}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

type PinChange = {
  oldPin?: string;
};

@ValidatorConstraint({ name: 'newPinIsDifferent', async: false })
class NewPinIsDifferentConstraint implements ValidatorConstraintInterface {
  validate(newPin: unknown, args: ValidationArguments): boolean {
    const { oldPin } = args.object as PinChange;
    return typeof oldPin === 'string' && typeof newPin === 'string' && oldPin !== newPin;
  }

  defaultMessage(): string {
    return 'Mã PIN mới không được trùng với mã PIN hiện tại.';
  }
}

export class PosLoginDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_MOBILE_PHONE_PATTERN)
  phoneNumber!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  pinCode!: string;
}

export class CreateEmployeeDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  employeeCode!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_MOBILE_PHONE_PATTERN)
  phoneNumber!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(pinPattern)
  pinCode!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  roleId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  hourlyWage?: number | null;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: string | null;

  @IsOptional()
  @IsString()
  @Matches(datePattern)
  dob?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;
}

export class UpdateEmployeeDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_MOBILE_PHONE_PATTERN)
  phoneNumber?: string;

  @IsOptional()
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(pinPattern)
  pinCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roleId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  hourlyWage?: number | null;

  @IsOptional()
  @IsIn(['male', 'female', 'other'])
  gender?: string | null;

  @IsOptional()
  @IsString()
  @Matches(datePattern)
  dob?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2048)
  imageUrl?: string | null;
}

export class ChangePinDto {
  @IsString()
  @Matches(pinPattern)
  oldPin!: string;

  @Validate(NewPinIsDifferentConstraint)
  @IsString()
  @Matches(pinPattern)
  newPin!: string;
}
