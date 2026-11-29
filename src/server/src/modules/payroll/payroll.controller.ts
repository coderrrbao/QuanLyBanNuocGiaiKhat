import { Controller, Get, Query } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { ShiftSchedule } from '../shift/shift_schedule/shift-schedule.js';

@Controller('payroll')
@Authorize('ADMIN')
export class PayrollController {
  constructor(private readonly shiftSchedule: ShiftSchedule) {}

  @Get()
  findMonthly(@Query('month') month?: string) {
    const selectedMonth = month ?? new Date().toISOString().slice(0, 7);
    return this.shiftSchedule.findMonthlyPayroll(selectedMonth);
  }
}
