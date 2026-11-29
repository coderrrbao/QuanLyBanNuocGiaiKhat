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
import { Authorize } from '../../../common/decorators/authorize.decorator.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory-auth.js';
import { CreateTransferTicketDto } from './dto/create-transfer-ticket.dto.js';
import { InventoryTransferTicket } from './inventory-transfer-ticket.js';

@Controller('inventory/transfers')
@Authorize('ADMIN')
export class InventoryTransferController {
  constructor(private readonly transferTicket: InventoryTransferTicket) {}

  @Get()
  @Authorize('ADMIN', 'MANAGER')
  findTickets(
    @Query('branchId') branchId: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER') {
      return this.transferTicket.findTickets(identity.branchId, true);
    }
    if (branchId === undefined) return this.transferTicket.findTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.transferTicket.findTickets(parsedBranchId);
  }

  @Get(':id')
  @Authorize('ADMIN', 'MANAGER')
  getTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.transferTicket.getTicketById(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post()
  createTicket(
    @Body() input: CreateTransferTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { employeeId } = getAdminIdentity(request);
    return this.transferTicket.createTicket(input, employeeId);
  }

  @Patch(':id')
  updateTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateTransferTicketDto,
  ) {
    return this.transferTicket.updateTicket(id, input);
  }

  @Patch(':id/cancel')
  cancelTicket(@Param('id', ParseIntPipe) id: number) {
    return this.transferTicket.cancelTicket(id);
  }

  @Post(':id/dispatch')
  dispatchTicket(@Param('id', ParseIntPipe) id: number) {
    return this.transferTicket.dispatchTicket(id);
  }

  @Post(':id/receive')
  @Authorize('ADMIN', 'MANAGER')
  receiveTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.transferTicket.receiveTicket(
      id,
      identity.employeeId,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }
}
