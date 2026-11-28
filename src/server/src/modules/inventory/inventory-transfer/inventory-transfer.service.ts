import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateTransferTicketDto } from './dto/create-transfer-ticket.dto.js';
import { InventoryTransferRepository } from './inventory-transfer.repository.js';

@Injectable()
export class InventoryTransferService {
  constructor(private readonly repository: InventoryTransferRepository) {}

  findTickets(branchId?: number, destinationOnly = false) {
    return this.repository.findTickets(branchId, destinationOnly);
  }

  getTicketById(id: number, destinationBranchId?: number) {
    return this.repository.getTicketById(id, destinationBranchId);
  }

  createTicket(input: CreateTransferTicketDto, employeeId: number | null) {
    this.validateTicketInput(input);
    return this.repository.createTicket(
      input,
      `TF-${randomUUID()}`,
      employeeId,
    );
  }

  updateTicket(id: number, input: CreateTransferTicketDto) {
    this.validateTicketInput(input);
    return this.repository.updateTicket(id, input);
  }

  cancelTicket(id: number) {
    return this.repository.cancelTicket(id);
  }

  private validateTicketInput(input: CreateTransferTicketDto) {
    if (input.fromBranchId === input.toBranchId) {
      throw new BadRequestException('Source and destination branches must differ.');
    }
    const batchIds = input.details.map((detail) => detail.batchId);
    if (new Set(batchIds).size !== batchIds.length) {
      throw new BadRequestException(
        'Each inventory batch can appear only once in a transfer ticket.',
      );
    }
  }

  dispatchTicket(id: number) {
    return this.repository.dispatchTicket(id);
  }

  receiveTicket(id: number, employeeId: number | null, destinationBranchId?: number) {
    return this.repository.receiveTicket(id, employeeId, destinationBranchId);
  }
}
