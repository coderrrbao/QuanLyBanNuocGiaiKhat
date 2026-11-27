import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateRoleDto, UpdateRoleDto } from './role.dto.js';
import { RoleService } from './role.service.js';

@Controller('role')
@Authorize('ADMIN')
export class RolesController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  findAll() {
    return this.roleService.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.roleService.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.roleService.findOne(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateRoleDto) {
    return this.roleService.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateRoleDto) {
    return this.roleService.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.roleService.delete(params.code);
  }
}
