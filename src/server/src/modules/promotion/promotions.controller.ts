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
} from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { VoucherParamsDto } from '../../common/dto/voucher-params.dto.js';
import { CreatePromotionDto, UpdatePromotionDto } from './promotion.dto.js';
import { PromotionService } from './promotion.service.js';

@Controller('promotion')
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
  verifyVoucher(@Param() params: VoucherParamsDto, @Query('branchId') branchId?: string) {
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