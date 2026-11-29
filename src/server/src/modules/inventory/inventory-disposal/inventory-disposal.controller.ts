import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  ParseIntPipe,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../../common/pos-identity.js';
import { CreateDisposalTicketDto } from './dto/create-disposal-ticket.dto.js';
import { InventoryDisposalTicket } from './inventory-disposal-ticket.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory-auth.js';

@Controller('inventory/disposal-tickets')
export class InventoryDisposalController {
  constructor(private readonly disposalTicket: InventoryDisposalTicket) {}

  @Get()
  @Authorize('ADMIN', 'STAFF')
  findTickets(@Query('branchId') branchId: string | undefined, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN') {
      const identity = getAdminIdentity(request);
      if (branchId === undefined) return this.disposalTicket.findTickets();
      const parsedBranchId = Number(branchId);
      if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
        throw new BadRequestException('branchId must be a positive integer.');
      }
      return this.disposalTicket.findTickets(parsedBranchId);
    }
    const posRequest = request as Request;
    const identity = getPosIdentity(posRequest);
    if (identity.roleCode !== 'ADMIN') return this.disposalTicket.findTickets(identity.branchId);
    if (branchId === undefined) return this.disposalTicket.findTickets();

    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.disposalTicket.findTickets(parsedBranchId);
  }

  @Get(':id')
  @Authorize('ADMIN', 'STAFF')
  getTicket(@Param('id', ParseIntPipe) id: number, @Req() request: Request) {
    const identity = getPosIdentity(request);
    return this.disposalTicket.getTicketById(
      id,
      identity.roleCode === 'ADMIN' ? undefined : identity.branchId,
    );
  }

  @Post()
  @Authorize('ADMIN', 'STAFF')
  createTicket(@Body() input: CreateDisposalTicketDto, @Req() request: Request) {
    return this.disposalTicket.createTicket(input, getPosIdentity(request));
  }

  @Patch(':id/approve')
  @Authorize('ADMIN', 'MANAGER')
  approveTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.disposalTicket.approveTicket(
      id,
      identity.employeeId,
      identity.roleCode === 'MANAGER' ? identity.branchId ?? undefined : undefined,
    );
  }

  @Patch(':id/cancel')
  @Authorize('ADMIN', 'MANAGER')
  cancelTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.disposalTicket.cancelTicket(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId ?? undefined : undefined,
    );
  }
}
