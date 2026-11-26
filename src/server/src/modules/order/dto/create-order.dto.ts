import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsInt,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateOrderToppingDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  toppingId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity = 1;
}

export class CreateOrderItemDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  productId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sizeId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderToppingDto)
  toppings: CreateOrderToppingDto[] = [];

  @Type(() => Number)
  @IsInt()
  @IsIn([0, 30, 50, 70, 100, 120])
  icePercentage = 100;

  @Type(() => Number)
  @IsInt()
  @IsIn([0, 30, 50, 70, 100])
  sugarPercentage = 100;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class CreateOrderDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  branchId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  employeeId!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  shiftId!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  customerId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  voucherCode?: string;

  @IsIn(['CASH', 'bankTransfer', 'WALLET'])
  paymentMethod!: 'CASH' | 'bankTransfer' | 'WALLET';

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  cashReceived = 0;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];
}
