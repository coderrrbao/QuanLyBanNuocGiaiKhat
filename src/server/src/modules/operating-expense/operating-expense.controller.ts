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
import { OperatingExpense } from './operating-expense.js';

@Controller('operating-expenses')
@Authorize('ADMIN', 'MANAGER')
export class OperatingExpenseController {
  constructor(private readonly operatingExpense: OperatingExpense) {}

  @Get('options')
  getOptions(@Req() request: AuthenticatedRequest) {
    return this.operatingExpense.getOptions(getAdminIdentity(request));
  }

  @Get()
  findAll(
    @Query() query: OperatingExpenseQueryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.operatingExpense.findAll(query, identity);
  }

  @Get(':id')
  findById(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.findById(id, getAdminIdentity(request));
  }

  @Post()
  create(
    @Body() input: CreateOperatingExpenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.create(input, getAdminIdentity(request));
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateOperatingExpenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.update(id, input, getAdminIdentity(request));
  }

  @Patch(':id/approve')
  @Authorize('ADMIN')
  approve(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.approve(id, getAdminIdentity(request));
  }

  @Patch(':id/reject')
  @Authorize('ADMIN')
  reject(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: RejectOperatingExpenseDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.reject(id, input.reason, getAdminIdentity(request));
  }

  @Patch(':id/restore')
  @Authorize('ADMIN')
  restore(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.restore(id, getAdminIdentity(request));
  }

  @Delete(':id')
  remove(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.operatingExpense.remove(id, getAdminIdentity(request));
  }
}
