import { Module } from '@nestjs/common';
import { OperatingExpenseController } from './operating-expense.controller.js';
import { OperatingExpense } from './operating-expense.js';

@Module({
  controllers: [OperatingExpenseController],
  providers: [OperatingExpense],
})
export class OperatingExpenseModule {}
