import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { PayrollService } from './payroll.service.js';

@Controller('payroll')
@Authorize('ADMIN')
export class PayrollController {
  constructor(private readonly service: PayrollService) {}

  @Get()
  findMonthly(@Query('month') month?: string) {
    const selectedMonth = month ?? new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(selectedMonth)) {
      throw new BadRequestException('month must use YYYY-MM format.');
    }
    return this.service.findMonthly(selectedMonth);
  }
}
