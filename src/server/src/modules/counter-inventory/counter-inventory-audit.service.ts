import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateCounterAuditTicketDto } from './dto/create-counter-audit-ticket.dto.js';
import { CounterInventoryAuditRepository } from './counter-inventory-audit.repository.js';

@Injectable()
export class CounterInventoryAuditService {
  constructor(private readonly repository: CounterInventoryAuditRepository) {}

  findTickets(branchId?: number) {
    return this.repository.findTickets(branchId);
  }

  getTicketById(id: number, branchId?: number | null) {
    return this.repository.getTicketById(id, branchId);
  }

  createTicket(input: CreateCounterAuditTicketDto, employeeId: number | null) {
    this.validateDetails(input);
    return this.repository.createTicket(input, `CAUD-${randomUUID()}`, employeeId);
  }

  updateTicket(input: CreateCounterAuditTicketDto, id: number) {
    this.validateDetails(input);
    return this.repository.updateTicket(input, id);
  }

  private validateDetails(input: CreateCounterAuditTicketDto) {
    const counterIds = input.details.map(detail => detail.counterId);
    if (new Set(counterIds).size !== counterIds.length) {
      throw new BadRequestException('Mỗi lô quầy chỉ được kiểm kê một lần trong một phiếu.');
    }
  }

  confirmTicket(id: number, employeeId: number | null, branchId?: number | null) {
    return this.repository.confirmTicket(id, employeeId, branchId);
  }

  cancelTicket(id: number, branchId?: number | null) {
    return this.repository.cancelTicket(id, branchId);
  }
}
