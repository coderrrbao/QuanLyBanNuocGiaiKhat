import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getAdminIdentity, type AuthenticatedRequest } from '../inventory/inventory-auth.js';
import {
  CreateOperatingExpenseDto,
  OperatingExpenseQueryDto,
  RejectOperatingExpenseDto,
} from './dto/operating-expense.dto.js';
import { OperatingExpenseService } from './operating-expense.service.js';

@Controller('operating-expenses')
@Authorize('ADMIN', 'MANAGER')
export class OperatingExpenseController {
  constructor(private readonly service: OperatingExpenseService) {}

  @Get('options')
  getOptions(@Req() request: AuthenticatedRequest) {
    return this.service.getOptions(getAdminIdentity(request));
  }

  @Get()
  findAll(
    @Query() query: OperatingExpenseQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.service.findAll(query, identity);
  }

  @Get(':id')
  findById(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.findById(id, getAdminIdentity(request));
  }

  @Post()
  create(
    @Body() input: CreateOperatingExpenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.create(input, getAdminIdentity(request));
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateOperatingExpenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.update(id, input, getAdminIdentity(request));
  }

  @Patch(':id/approve')
  @Authorize('ADMIN')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.approve(id, getAdminIdentity(request));
  }

  @Patch(':id/reject')
  @Authorize('ADMIN')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: RejectOperatingExpenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.reject(id, input.reason, getAdminIdentity(request));
  }

  @Patch(':id/restore')
  @Authorize('ADMIN')
  restore(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.restore(id, getAdminIdentity(request));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.remove(id, getAdminIdentity(request));
  }
}
