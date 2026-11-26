import { Module } from '@nestjs/common';
import { OperatingExpenseController } from './operating-expense.controller.js';
import { OperatingExpenseRepository } from './operating-expense.repository.js';
import { OperatingExpenseService } from './operating-expense.service.js';

@Module({
  controllers: [OperatingExpenseController],
  providers: [OperatingExpenseRepository, OperatingExpenseService],
})
export class OperatingExpenseModule {}
