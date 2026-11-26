import { BadRequestException, Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CreateUserDto, UpdateUserDto } from './user.dto.js';
import { UserService } from './user.service.js';
import { getAdminIdentity, type AuthenticatedRequest } from '../inventory/inventory-auth.js';

@Controller('user')
@Authorize('ADMIN')
export class UsersController {
  constructor(private readonly userService: UserService) {}

  @Get('audit/logs')
  @Authorize('ADMIN', 'MANAGER')
  findAuditLogs(@Query('branchId') branchId: string | undefined, @Req() request: AuthenticatedRequest) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER') return this.userService.findAuditLogs(identity.branchId ?? undefined);
    if (branchId === undefined) return this.userService.findAuditLogs();
    const parsed = Number(branchId);
    if (!Number.isInteger(parsed) || parsed < 1) throw new BadRequestException('branchId must be a positive integer.');
    return this.userService.findAuditLogs(parsed);
  }

  @Patch('audit/logs/:id/status')
  @Authorize('ADMIN', 'MANAGER')
  updateAuditLogStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { status: 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED'; employeeId?: number },
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    if (!['VERIFIED', 'SUSPICIOUS', 'LOCKED'].includes(body.status)) {
      throw new BadRequestException('Trạng thái nhật ký không hợp lệ.');
    }
    return this.userService.updateAuditLogStatus(id, body.status, body.employeeId);
  }

  @Get()
  findAll() {
    return this.userService.findAll();
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.userService.getById(id);
  }

  @Post()
  create(@Body() body: CreateUserDto) {
    return this.userService.create(body);
  }

  @Patch(':id')
  updatePatch(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateUserDto) {
    return this.userService.update(id, body);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: UpdateUserDto) {
    return this.userService.update(id, body);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.userService.delete(id);
  }
}
