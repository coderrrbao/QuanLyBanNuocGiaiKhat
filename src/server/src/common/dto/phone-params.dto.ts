import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

export class PhoneParamsDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(/(84|0[3|5|7|8|9])+([0-9]{8})\b/)
  phone!: string;
}
