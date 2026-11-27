import { Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateImportTicketDto } from './dto/create-import-ticket.dto.js';
import { InventoryBatchService } from '../inventory-batch/inventory-batch.service.js';
import { InventoryImportRepository } from './inventory-import.repository.js';

@Injectable()
export class InventoryImportService {
  constructor(
    private readonly repository: InventoryImportRepository,
    private readonly batchService: InventoryBatchService,
  ) {}

  findImportTickets(branchId?: number) {
    return this.repository.findImportTickets(branchId);
  }

  getImportTicketById(id: number) {
    return this.repository.getImportTicketById(id);
  }

  createImportTicket(
    input: CreateImportTicketDto,
    employeeId: number | null,
    employeeName: string | null,
  ) {
    const importDate = input.importTime?.slice(0, 10)
      ?? new Date().toISOString().slice(0, 10);
    const ticketCode = `IMP-${randomUUID()}`;
    const batches = this.batchService.createBatches(input.batches, importDate);

    return this.repository.createImportTicket(
      input,
      ticketCode,
      employeeId,
      employeeName,
      batches,
    );
  }

  updateImportTicket(
    id: number,
    input: CreateImportTicketDto,
    employeeId: number | null,
  ) {
    const importDate = input.importTime?.slice(0, 10)
      ?? new Date().toISOString().slice(0, 10);
    const batches = this.batchService.createBatches(input.batches, importDate);
    return this.repository.updateImportTicket(id, input, employeeId, batches);
  }

  cancelImportTicket(id: number) {
    return this.repository.cancelImportTicket(id);
  }
}
