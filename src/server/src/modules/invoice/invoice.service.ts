import { Injectable } from '@nestjs/common';
import { InvoiceRepository } from './invoice.repository.js';

@Injectable()
export class InvoiceService {
  constructor(private readonly repository: InvoiceRepository) {}

  async findAll(branchId?: number) {
    return (await this.repository.findAll(branchId)).rows;
  }

  async findTopProducts(query: { fromDate?: string; toDate?: string; branchId?: number }) {
    return (await this.repository.findTopProducts(query)).rows;
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  findForShift(shiftId: number, scope?: { branchId: number; employeeId: number }) {
    return this.repository.findForShift(shiftId, scope).then((result) => result.rows);
  }

  findOne(code: string) {
    return this.repository.getByCode(code);
  }

  create(input: Record<string, unknown>) {
    return this.repository.create(input);
  }

  update(code: string, input: Record<string, unknown>) {
    return this.repository.update(code, input);
  }

  cancel(code: string, reason: string, cancelledById: number | null, cancelledByName: string | null) {
    return this.repository.cancel(code, reason, cancelledById, cancelledByName);
  }

  delete(code: string) {
    return this.repository.delete(code);
  }
}
