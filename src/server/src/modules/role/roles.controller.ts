import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateRoleDto, UpdateRoleDto } from './role.dto.js';
import { Role } from './role.js';

@Controller('role')
@Authorize('ADMIN')
export class RolesController {
  constructor(private readonly role: Role) {}

  @Get()
  findAll() {
    return this.role.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.role.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.role.getByCode(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateRoleDto) {
    return this.role.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateRoleDto) {
    return this.role.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.role.delete(params.code);
  }
}
