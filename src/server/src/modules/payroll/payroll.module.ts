import { Module } from '@nestjs/common';
import { PayrollController } from './payroll.controller.js';
import { ShiftScheduleModule } from '../shift/shift_schedule/shift_schedule.module.js';

@Module({
  imports: [ShiftScheduleModule],
  controllers: [PayrollController],
})
export class PayrollModule {}
