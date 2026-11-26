import { Injectable } from '@nestjs/common';
import { CreateEmployeeDto, UpdateEmployeeDto } from './employee.dto.js';
import { EmployeeRepository } from './employee.repository.js';

@Injectable()
export class EmployeeService {
  constructor(private readonly employeeRepository: EmployeeRepository) {}

  async findAll() {
    return (await this.employeeRepository.findAll()).rows;
  }

  getById(id: number) {
    return this.employeeRepository.getById(id);
  }

  findOne(code: string) {
    return this.employeeRepository.getByCode(code);
  }

  create(input: CreateEmployeeDto) {
    return this.employeeRepository.create(input);
  }

  update(code: string, input: UpdateEmployeeDto) {
    return this.employeeRepository.update(code, input);
  }

  delete(code: string) {
    return this.employeeRepository.delete(code);
  }
}
