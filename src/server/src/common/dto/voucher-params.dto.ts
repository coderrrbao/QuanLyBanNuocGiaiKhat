import { Transform } from 'class-transformer';
import { IsString, MinLength } from 'class-validator';

export class VoucherParamsDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() : value)
  @IsString()
  @MinLength(1)
  voucherCode!: string;
}
