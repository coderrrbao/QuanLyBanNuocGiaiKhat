import { Injectable } from '@nestjs/common';
import { PayrollRepository } from './payroll.repository.js';

@Injectable()
export class PayrollService {
  constructor(private readonly repository: PayrollRepository) {}

  findMonthly(month: string) {
    return this.repository.findMonthly(month);
  }
}
