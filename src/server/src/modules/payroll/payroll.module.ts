import { Module } from '@nestjs/common';
import { PayrollController } from './payroll.controller.js';
import { PayrollRepository } from './payroll.repository.js';
import { PayrollService } from './payroll.service.js';

@Module({
  controllers: [PayrollController],
  providers: [PayrollRepository, PayrollService],
})
export class PayrollModule {}
