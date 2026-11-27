import { IsIn } from 'class-validator';

export class ResolveWorkShiftDifferenceDto {
  @IsIn(['NONE', 'storeExpense', 'refundCustomer'])
  differenceStatus!: 'NONE' | 'storeExpense' | 'refundCustomer';
}
