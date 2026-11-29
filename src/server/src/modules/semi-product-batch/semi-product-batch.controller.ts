import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import {
  CreateSemiProductBatchDto,
  DisposeSemiProductBatchDto,
  SemiProductBatchQueryDto,
  UpdateSemiProductBatchDto,
  UpdateSemiProductBatchRemainingDto,
} from './semi-product-batch.dto.js';
import { SemiProductBatch } from './semi-product-batch.js';

@Controller('semi-product-batches')
@Authorize('STAFF')
export class SemiProductBatchController {
  constructor(private readonly semiProductBatch: SemiProductBatch) {}

  @Get('catalog')
  findCatalog() {
    return this.semiProductBatch.findCatalog();
  }

  @Get()
  findBatches(
    @Query() query: SemiProductBatchQueryDto,
    @Req() request: Request,
  ) {
    return this.semiProductBatch.findBatches(this.getStaffIdentity(request).branchId, query);
  }

  @Get(':id')
  getBatchById(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.semiProductBatch.getBatchById(id, this.getStaffIdentity(request).branchId);
  }

  @Post()
  create(
    @Body() input: CreateSemiProductBatchDto,
    @Req() request: Request,
  ) {
    return this.semiProductBatch.create(input, this.getStaffIdentity(request));
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSemiProductBatchDto,
    @Req() request: Request,
  ) {
    return this.semiProductBatch.update(id, input, this.getStaffIdentity(request));
  }

  @Patch(':id/remaining')
  updateRemaining(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSemiProductBatchRemainingDto,
    @Req() request: Request,
  ) {
    return this.semiProductBatch.updateRemaining(id, input, this.getStaffIdentity(request));
  }

  @Post(':id/dispose')
  dispose(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: DisposeSemiProductBatchDto,
    @Req() request: Request,
  ) {
    return this.semiProductBatch.dispose(id, input, this.getStaffIdentity(request));
  }

  private getStaffIdentity(request: Request) {
    const identity = getPosIdentity(request);
    if (identity.roleCode === 'ADMIN') {
      throw new ForbiddenException('Thao tác này chỉ dành cho nhân viên POS.');
    }
    return identity;
  }
}
