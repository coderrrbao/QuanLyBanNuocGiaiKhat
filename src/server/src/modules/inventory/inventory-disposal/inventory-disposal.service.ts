import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { PosIdentity } from '../../../common/pos-identity.js';
import type { CreateDisposalTicketDto } from './dto/create-disposal-ticket.dto.js';
import { InventoryDisposalRepository } from './inventory-disposal.repository.js';

@Injectable()
export class InventoryDisposalService {
  constructor(private readonly repository: InventoryDisposalRepository) {}

  findTickets(branchId?: number) {
    return this.repository.findTickets(branchId);
  }

  getTicketById(id: number, branchId?: number) {
    return this.repository.getTicketById(id, branchId);
  }

  createTicket(input: CreateDisposalTicketDto, identity: PosIdentity) {
    if (input.details.length === 0) {
      throw new BadRequestException('Phiếu hủy phải có ít nhất một chi tiết.');
    }

    const inventoryScope = identity.roleCode === 'ADMIN'
      ? input.inventoryScope ?? 'BRANCH'
      : 'COUNTER';
    const branchId = identity.roleCode === 'ADMIN' ? input.branchId : identity.branchId;
    if (!branchId) throw new BadRequestException('Vui lòng chọn chi nhánh.');

    const branchDetails: Array<{ batchId: number; quantity: number }> = [];
    const counterDetails: Array<{ counterId: number; quantity: number }> = [];
    for (const detail of input.details) {
      if (inventoryScope === 'BRANCH') {
        if (detail.batchId === undefined || detail.counterId !== undefined) {
          throw new BadRequestException('Phiếu hủy kho chi nhánh chỉ nhận batchId.');
        }
        branchDetails.push({ batchId: detail.batchId, quantity: detail.quantity });
      } else {
        if (detail.counterId === undefined || detail.batchId !== undefined) {
          throw new BadRequestException('Phiếu hủy kho quầy chỉ nhận counterId.');
        }
        counterDetails.push({ counterId: detail.counterId, quantity: detail.quantity });
      }
    }
    const detailIds = inventoryScope === 'BRANCH'
      ? branchDetails.map(detail => detail.batchId)
      : counterDetails.map(detail => detail.counterId);
    if (new Set(detailIds).size !== detailIds.length) {
      throw new BadRequestException('Mỗi lô chỉ được xuất hiện một lần trong phiếu hủy.');
    }

    const ticketCode = `DSP-${randomUUID()}`;
    const context = {
      branchId,
      employeeId: identity.employeeId,
      createdByRole: identity.roleCode === 'ADMIN' ? 'ADMIN' as const : 'STAFF' as const,
      confirmedById: null,
      supplierId: null,
      shiftId: input.shiftId ?? null,
      requireOpenShift: identity.roleCode !== 'ADMIN',
    };

    if (inventoryScope === 'COUNTER') {
      return this.repository.createCounterTicket(
        input,
        ticketCode,
        context,
        counterDetails,
      );
    }

    return this.repository.createTicket(
      { ...input, branchId, inventoryScope },
      ticketCode,
      context.employeeId,
      context.supplierId,
      context.shiftId,
      branchDetails,
    );
  }

  approveTicket(id: number, employeeId: number | null, branchId?: number) {
    return this.repository.approveTicket(id, employeeId, branchId);
  }

  cancelTicket(id: number, branchId?: number) {
    return this.repository.cancelTicket(id, branchId);
  }
}
