import { BadRequestException, Injectable } from '@nestjs/common';
import type { AdminIdentity } from '../inventory/inventory-auth.js';
import type {
  CreateOperatingExpenseDto,
  OperatingExpenseQueryDto,
} from './dto/operating-expense.dto.js';
import { OperatingExpenseRepository } from './operating-expense.repository.js';

@Injectable()
export class OperatingExpenseService {
  constructor(private readonly repository: OperatingExpenseRepository) {}

  getOptions(identity: AdminIdentity) {
    return this.repository.getOptions(identity);
  }

  findAll(query: OperatingExpenseQueryDto, identity: AdminIdentity) {
    this.validateDateRange(query);
    return this.repository.findAll(query, identity);
  }

  findById(id: number, identity: AdminIdentity) {
    return this.repository.findById(id, identity);
  }

  create(input: CreateOperatingExpenseDto, identity: AdminIdentity) {
    return this.repository.create(input, identity);
  }

  update(id: number, input: CreateOperatingExpenseDto, identity: AdminIdentity) {
    return this.repository.update(id, input, identity);
  }

  approve(id: number, identity: AdminIdentity) {
    return this.repository.approve(id, identity);
  }

  reject(id: number, reason: string, identity: AdminIdentity) {
    if (!reason) throw new BadRequestException('Vui lòng nhập lý do từ chối.');
    return this.repository.reject(id, reason, identity);
  }

  remove(id: number, identity: AdminIdentity) {
    return this.repository.remove(id, identity);
  }

  restore(id: number, identity: AdminIdentity) {
    return this.repository.restore(id, identity);
  }

  private validateDateRange(query: OperatingExpenseQueryDto) {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
  }
}
