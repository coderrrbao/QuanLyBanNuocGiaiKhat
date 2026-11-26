import { Body, Controller, Get, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import { CreateCounterInventoryDeductionDto } from './dto/create-counter-inventory-deduction.dto.js';
import { CreateCounterInventoryExportDto } from './dto/create-counter-inventory-export.dto.js';
import { CounterInventoryQueryDto } from './dto/counter-inventory-query.dto.js';
import { CounterInventoryService } from './counter-inventory.service.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory/inventory-auth.js';

@Controller('counter-inventory')
export class CounterInventoryController {
  constructor(private readonly counterInventoryService: CounterInventoryService) {}

  @Get('stock')
  @Authorize('ADMIN', 'MANAGER', 'CASHIER', 'BARISTA')
  findStock(@Query() query: CounterInventoryQueryDto, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN' || role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      return this.counterInventoryService.findStock(identity.roleCode === 'MANAGER'
        ? { ...query, branchId: identity.branchId ?? undefined }
        : query);
    }
    const identity = getPosIdentity(request);
    return this.counterInventoryService.findStock(identity.roleCode === 'ADMIN'
      ? query
      : { ...query, branchId: identity.branchId });
  }

  @Get('batches')
  @Authorize('ADMIN', 'MANAGER', 'CASHIER', 'BARISTA')
  findBatches(@Query() query: CounterInventoryQueryDto, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN' || role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      return this.counterInventoryService.findBatches(identity.roleCode === 'MANAGER'
        ? { ...query, branchId: identity.branchId ?? undefined }
        : query);
    }
    const identity = getPosIdentity(request);
    return this.counterInventoryService.findBatches(identity.roleCode === 'ADMIN'
      ? query
      : { ...query, branchId: identity.branchId });
  }

  @Post('exports')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  exportToCounter(@Body() body: CreateCounterInventoryExportDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    return this.counterInventoryService.exportToCounter(identity.roleCode === 'ADMIN'
      ? body
      : { ...body, branchId: identity.branchId });
  }

  @Post('deductions')
  @Authorize('ADMIN')
  deductStock(@Body() body: CreateCounterInventoryDeductionDto) {
    return this.counterInventoryService.deductStock(body);
  }
}
