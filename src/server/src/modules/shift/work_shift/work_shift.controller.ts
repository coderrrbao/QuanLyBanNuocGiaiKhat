import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { Authorize } from '../../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../../common/pos-identity.js';
import type { Request } from 'express';
import { CloseWorkShiftDto } from './dto/close-work-shift.dto.js';
import { OpenWorkShiftDto } from './dto/open-work-shift.dto.js';
import { ResolveWorkShiftDifferenceDto } from './dto/resolve-work-shift-difference.dto.js';
import { WorkShiftQueryDto } from './dto/work-shift-query.dto.js';
import { ShiftWorkService } from './work_shift.service.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../../inventory/inventory-auth.js';

@Controller('shift/work')
export class ShiftWorkController {
  constructor(private readonly shiftWorkService: ShiftWorkService) {}

  @Get('current-summary')
  @Authorize('ADMIN', 'STAFF')
  getCurrentSummary(@Query() query: WorkShiftQueryDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    return this.shiftWorkService.getCurrentSummary(identity.roleCode === 'ADMIN'
      ? query
      : { ...query, branchId: identity.branchId, employeeId: identity.employeeId });
  }

  @Get()
  @Authorize('ADMIN', 'MANAGER')
  findAll(@Query() query: WorkShiftQueryDto, @Req() request: AuthenticatedRequest) {
    const identity = getAdminIdentity(request);
    return this.shiftWorkService.findAll(identity.roleCode === 'MANAGER'
      ? { ...query, branchId: identity.branchId ?? undefined }
      : query);
  }

  @Get(':id/attendance')
  @Authorize('ADMIN')
  findAttendance(@Param('id', ParseIntPipe) id: number) {
    return this.shiftWorkService.findAttendance(id);
  }

  @Get(':id')
  @Authorize('ADMIN')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.shiftWorkService.findById(id);
  }

  @Post()
  @Authorize('ADMIN', 'STAFF')
  open(@Body() input: OpenWorkShiftDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    if (identity.roleCode === 'STAFF' && !input.scheduleId) {
      throw new BadRequestException('Nhân viên chỉ được mở ca theo lịch đã được phân công.');
    }
    return this.shiftWorkService.open(identity.roleCode === 'ADMIN'
      ? input
      : { ...input, branchId: identity.branchId, employeeId: identity.employeeId });
  }

  @Post(':id/close')
  @Authorize('ADMIN', 'MANAGER', 'STAFF')
  close(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CloseWorkShiftDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN' || role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      return this.shiftWorkService.close(
        id,
        input,
        identity.roleCode === 'MANAGER' && identity.branchId
          ? { branchId: identity.branchId }
          : undefined,
      );
    }
    const identity = getPosIdentity(request);
    return this.shiftWorkService.close(id, input, identity.roleCode === 'ADMIN'
      ? undefined
      : { branchId: identity.branchId, employeeId: identity.employeeId });
  }

  @Patch(':id/difference')
  @Authorize('ADMIN', 'MANAGER')
  resolveDifference(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: ResolveWorkShiftDifferenceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.shiftWorkService.resolveDifference(
      id,
      body.differenceStatus,
      identity.roleCode === 'MANAGER' ? identity.branchId : null,
    );
  }
}
