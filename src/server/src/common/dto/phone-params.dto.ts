import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';
import { VIETNAMESE_MOBILE_PHONE_PATTERN } from '../validation-patterns.js';

export class PhoneParamsDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(VIETNAMESE_MOBILE_PHONE_PATTERN)
  phone!: string;
}
