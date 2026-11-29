import { Module } from '@nestjs/common';
import { Employee } from './employee.js';
import { EmployeesController } from './employees.controller.js';

@Module({
  controllers: [EmployeesController],
  providers: [Employee],
})
export class EmployeeModule {}
