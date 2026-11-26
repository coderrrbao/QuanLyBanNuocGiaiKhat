import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

export class PosLoginDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(/^\d{4,8}$/)
  pinCode!: string;
}
