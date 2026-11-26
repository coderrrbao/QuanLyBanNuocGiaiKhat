import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ConfirmAuditTicketDto {
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string | null;
}
