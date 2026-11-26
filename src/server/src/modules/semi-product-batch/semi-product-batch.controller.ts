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
import { SemiProductBatchService } from './semi-product-batch.service.js';

function staffIdentity(request: Request) {
  const identity = getPosIdentity(request);
  if (identity.roleCode === 'ADMIN') {
    throw new ForbiddenException('Thao tác này chỉ dành cho nhân viên POS.');
  }
  return identity;
}

@Controller('semi-product-batches')
@Authorize('CASHIER', 'BARISTA')
export class SemiProductBatchController {
  constructor(private readonly service: SemiProductBatchService) {}

  @Get('catalog')
  findCatalog() {
    return this.service.findCatalog();
  }

  @Get()
  findBatches(
    @Query() query: SemiProductBatchQueryDto,
    @Req() request: Request,
  ) {
    return this.service.findBatches(staffIdentity(request).branchId, query);
  }

  @Get(':id')
  getBatchById(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: Request,
  ) {
    return this.service.getBatchById(id, staffIdentity(request).branchId);
  }

  @Post()
  create(
    @Body() input: CreateSemiProductBatchDto,
    @Req() request: Request,
  ) {
    return this.service.create(input, staffIdentity(request));
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSemiProductBatchDto,
    @Req() request: Request,
  ) {
    return this.service.update(id, input, staffIdentity(request));
  }

  @Patch(':id/remaining')
  updateRemaining(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSemiProductBatchRemainingDto,
    @Req() request: Request,
  ) {
    return this.service.updateRemaining(id, input, staffIdentity(request));
  }

  @Post(':id/dispose')
  dispose(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: DisposeSemiProductBatchDto,
    @Req() request: Request,
  ) {
    return this.service.dispose(id, input, staffIdentity(request));
  }
}
