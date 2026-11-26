import { Module } from '@nestjs/common';
import { EmployeeRepository } from './employee.repository.js';
import { EmployeesController } from './employees.controller.js';
import { EmployeeService } from './employee.service.js';

@Module({
  controllers: [EmployeesController],
  providers: [EmployeeService, EmployeeRepository],
})
export class EmployeeModule {}
