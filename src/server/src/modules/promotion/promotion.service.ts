import { Injectable } from '@nestjs/common';
import {
  CreatePromotionDto,
  PosVoucherQueryDto,
  PosVoucherValidationDto,
  UpdatePromotionDto,
} from './promotion.dto.js';
import { PromotionRepository } from './promotion.repository.js';

@Injectable()
export class PromotionService {
  constructor(private readonly repository: PromotionRepository) {}

  async findAll() {
    return (await this.repository.findAll()).rows;
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  findOne(code: string) {
    return this.repository.getByCode(code);
  }

  verifyVoucher(voucherCode: string, branchId?: number) {
    return this.repository.getValidVoucher(voucherCode, branchId);
  }

  findPosEligibleVouchers(input: PosVoucherQueryDto, branchId: number) {
    return this.repository.findPosEligibleVouchers(
      input.customerId,
      branchId,
      input.items.map((item) => item.productId),
    );
  }

  validatePosVoucher(input: PosVoucherValidationDto, branchId: number) {
    return this.repository.validatePosVoucher(
      input.customerId,
      branchId,
      input.voucherCode,
      input.items.map((item) => item.productId),
    );
  }

  create(input: CreatePromotionDto) {
    return this.repository.create(input);
  }

  update(code: string, input: UpdatePromotionDto) {
    return this.repository.update(code, input);
  }

  delete(code: string) {
    return this.repository.delete(code);
  }
}