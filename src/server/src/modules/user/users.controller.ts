import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CreateUserDto, UpdateAuditLogStatusDto, UpdateUserDto } from './user.dto.js';
import { getAdminIdentity, type AuthenticatedRequest } from '../inventory/inventory-auth.js';
import { User } from './user.js';
import { SystemAuditLog } from './system-audit-log.js';

@Controller('user')
@Authorize('ADMIN')
export class UsersController {
  constructor(
    private readonly user: User,
    private readonly systemAuditLog: SystemAuditLog,
  ) {}

  @Get('audit/logs')
  @Authorize('ADMIN', 'MANAGER')
  findAuditLogs(@Query('branchId') branchId: string | undefined, @Req() request: AuthenticatedRequest) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER') return this.systemAuditLog.findAuditLogs(identity.branchId ?? undefined);
    if (branchId === undefined) return this.systemAuditLog.findAuditLogs();
    const parsed = Number(branchId);
    if (!Number.isInteger(parsed) || parsed < 1) throw new BadRequestException('branchId must be a positive integer.');
    return this.systemAuditLog.findAuditLogs(parsed);
  }

  @Patch('audit/logs/:id/status')
  @Authorize('ADMIN')
  updateAuditLogStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateAuditLogStatusDto,
  ) {
    return this.systemAuditLog.updateAuditLogStatus(id, body.status, body.employeeId);
  }

  @Get()
  findAll() {
    return this.user.findAll();
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.user.getById(id);
  }

  @Post()
  create(@Body() body: CreateUserDto) {
    return this.user.create(body);
  }

  @Patch(':id')
  updatePatch(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateUserDto) {
    return this.user.update(id, body);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateUserDto) {
    return this.user.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.user.delete(id);
  }
}
