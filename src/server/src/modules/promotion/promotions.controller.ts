import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { VoucherParamsDto } from '../../common/dto/voucher-params.dto.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import { CreatePromotionDto, UpdatePromotionDto } from './promotion.dto.js';
import { PromotionService } from './promotion.service.js';

@Controller('promotion')
@Authorize('ADMIN')
export class PromotionsController {
  constructor(private readonly promotionService: PromotionService) {}

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreatePromotionDto) {
    return this.promotionService.create(body);
  }

  @Get()
  findAll() {
    return this.promotionService.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.promotionService.getById(id);
  }

  @Get('voucher/:voucherCode')
  @Authorize('ADMIN', 'STAFF')
  verifyVoucher(
    @Param() params: VoucherParamsDto,
    @Query('branchId') branchId: string | undefined,
    @Req() request: Request,
  ) {
    const identity = getPosIdentity(request);
    if (identity.roleCode !== 'ADMIN') {
      return this.promotionService.verifyVoucher(params.voucherCode, identity.branchId);
    }
    if (branchId === undefined) return this.promotionService.verifyVoucher(params.voucherCode);
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.promotionService.verifyVoucher(params.voucherCode, parsedBranchId);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.promotionService.findOne(params.code);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdatePromotionDto) {
    return this.promotionService.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.promotionService.delete(params.code);
  }
}