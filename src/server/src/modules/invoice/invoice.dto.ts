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
} from 'class-validator';
import { VIETNAMESE_CONTACT_PHONE_PATTERN } from '../../common/validation-patterns.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class InvoiceMutationDto {
  [key: string]: unknown;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  invoiceCode?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  shiftId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  employeeId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  promotionId?: number | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  branchNameSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  employeeCodeSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  employeeNameSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  customerCodeSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  customerNameSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @Matches(VIETNAMESE_CONTACT_PHONE_PATTERN)
  @MaxLength(20)
  customerPhoneSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  customerTierNameSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  promotionCodeSnapshot?: string | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(255)
  promotionNameSnapshot?: string | null;

  @IsOptional()
  @IsIn(['NONE', 'promotionAuto', 'promotionVoucher', 'customerTier', 'manualOverride'])
  appliedDiscountSource?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  totalAmount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  discountAmount?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  manualDiscountReason?: string | null;

  @IsOptional()
  @IsIn(['CASH', 'bankTransfer', 'SPLIT'])
  paymentMethod?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  cashReceived?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  changeAmount?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  cancelReason?: string | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  cancelledById?: number | null;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  cancelledByNameSnapshot?: string | null;

  @IsOptional()
  @IsIn(['paid', 'cancelled'])
  processingStatus?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}

export class CancelInvoiceDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  reason!: string;
}
