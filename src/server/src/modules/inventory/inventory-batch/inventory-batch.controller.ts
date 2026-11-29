import { BadRequestException, Controller, Get, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../../common/pos-identity.js';
import {
  InventoryBatchQueryDto,
  InventoryStockQueryDto,
} from './dto/batch.dto.js';
import { InventoryBatch } from './inventory-batch.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory-auth.js';

@Controller('inventory')
export class InventoryBatchController {
  constructor(private readonly inventoryBatch: InventoryBatch) {}

  @Get('stock')
  @Authorize('ADMIN', 'MANAGER', 'STAFF')
  findStock(@Query() query: InventoryStockQueryDto, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN' || role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      return this.inventoryBatch.findStock(identity.roleCode === 'MANAGER'
        ? { ...query, branchId: identity.branchId ?? undefined }
        : query);
    }
    const identity = getPosIdentity(request);
    if (identity.branchId === null) {
      throw new BadRequestException('Tài khoản nhân viên cần thuộc một chi nhánh.');
    }
    return this.inventoryBatch.findStock({ ...query, branchId: identity.branchId });
  }

  @Get('batches')
  @Authorize('ADMIN', 'MANAGER')
  findBatches(@Query() query: InventoryBatchQueryDto, @Req() request: AuthenticatedRequest) {
    const identity = getAdminIdentity(request);
    return this.inventoryBatch.findBatches(identity.roleCode === 'MANAGER'
      ? { ...query, branchId: identity.branchId ?? undefined }
      : query);
  }
}
