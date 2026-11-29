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
import {
  CreatePromotionDto,
  PosVoucherQueryDto,
  PosVoucherValidationDto,
  UpdatePromotionDto,
} from './promotion.dto.js';
import { Promotion } from './promotion.js';

@Controller('promotion')
@Authorize('ADMIN')
export class PromotionsController {
  constructor(private readonly promotion: Promotion) {}

  @Post('pos-vouchers/eligible')
  @Authorize('ADMIN', 'STAFF')
  findPosEligibleVouchers(@Body() body: PosVoucherQueryDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    if (identity.branchId === null) {
      throw new BadRequestException('Không xác định được chi nhánh cho máy POS.');
    }
    return this.promotion.findPosEligibleVouchers(body, identity.branchId);
  }

  @Post('pos-vouchers/validate')
  @Authorize('ADMIN', 'STAFF')
  validatePosVoucher(@Body() body: PosVoucherValidationDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    if (identity.branchId === null) {
      throw new BadRequestException('Không xác định được chi nhánh cho máy POS.');
    }
    return this.promotion.validatePosVoucher(body, identity.branchId);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreatePromotionDto) {
    return this.promotion.create(body);
  }

  @Get()
  findAll() {
    return this.promotion.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.promotion.getById(id);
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
      return this.promotion.getValidVoucher(params.voucherCode, identity.branchId ?? undefined);
    }
    if (branchId === undefined) return this.promotion.getValidVoucher(params.voucherCode);
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.promotion.getValidVoucher(params.voucherCode, parsedBranchId);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.promotion.getByCode(params.code);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdatePromotionDto) {
    return this.promotion.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.promotion.delete(params.code);
  }
}