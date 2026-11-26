import { Transform } from 'class-transformer';
import { IsString, Matches, MinLength } from 'class-validator';

export class AdminLoginDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @MinLength(1)
  identifier!: string;

  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(/^\d{4,8}$/)
  pinCode!: string;
}
