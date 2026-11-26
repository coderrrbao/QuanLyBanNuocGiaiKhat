import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateEmployeeDto, UpdateEmployeeDto } from './employee.dto.js';
import { EmployeeService } from './employee.service.js';

@Controller('employee')
export class EmployeesController {
  constructor(private readonly employeeService: EmployeeService) {}

  @Get()
  @Authorize('ADMIN')
  findAll() {
    return this.employeeService.findAll();
  }

  @Get('id/:id')
  @Authorize('ADMIN')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.employeeService.getById(id);
  }

  @Get(':code')
  @Authorize('ADMIN')
  findByCode(@Param() params: CodeParamsDto) {
    return this.employeeService.findOne(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateEmployeeDto) {
    return this.employeeService.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateEmployeeDto) {
    return this.employeeService.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.employeeService.delete(params.code);
  }
}
