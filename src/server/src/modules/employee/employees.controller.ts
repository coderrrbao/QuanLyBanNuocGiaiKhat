import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateEmployeeDto, UpdateEmployeeDto } from './employee.dto.js';
import { Employee } from './employee.js';

@Controller('employee')
export class EmployeesController {
  constructor(private readonly employee: Employee) {}

  @Get()
  @Authorize('ADMIN')
  findAll() {
    return this.employee.findAll();
  }

  @Get('id/:id')
  @Authorize('ADMIN')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.employee.getById(id);
  }

  @Get(':code')
  @Authorize('ADMIN')
  findByCode(@Param() params: CodeParamsDto) {
    return this.employee.getByCode(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateEmployeeDto) {
    return this.employee.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateEmployeeDto) {
    return this.employee.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.employee.delete(params.code);
  }
}
