import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateAuditTicketDto } from './dto/create-audit-ticket.dto.js';
import { InventoryAuditRepository } from './inventory-audit.repository.js';

@Injectable()
export class InventoryAuditService {
  constructor(private readonly repository: InventoryAuditRepository) {}

  findTickets(branchId?: number) {
    return this.repository.findTickets(branchId);
  }

  getTicketById(id: number) {
    return this.repository.getTicketById(id);
  }

  createTicket(input: CreateAuditTicketDto, employeeId: number | null) {
    const batchIds = input.details.map((detail) => detail.batchId);
    if (new Set(batchIds).size !== batchIds.length) {
      throw new BadRequestException(
        'Each inventory batch can appear only once in an audit ticket.',
      );
    }
    return this.repository.createTicket(
      input,
      `AUD-${randomUUID()}`,
      employeeId,
    );
  }

  confirmTicket(id: number, employeeId: number | null, note?: string | null) {
    return this.repository.confirmTicket(id, employeeId, note);
  }
}
