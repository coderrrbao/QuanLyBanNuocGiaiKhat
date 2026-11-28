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
import { InventoryTransferService } from './inventory-transfer.service.js';

@Controller('inventory/transfers')
@Authorize('ADMIN')
export class InventoryTransferController {
  constructor(private readonly transferService: InventoryTransferService) {}

  @Get()
  @Authorize('ADMIN', 'MANAGER')
  findTickets(
    @Query('branchId') branchId: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER') {
      return this.transferService.findTickets(identity.branchId, true);
    }
    if (branchId === undefined) return this.transferService.findTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.transferService.findTickets(parsedBranchId);
  }

  @Get(':id')
  @Authorize('ADMIN', 'MANAGER')
  getTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.transferService.getTicketById(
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
    return this.transferService.createTicket(input, employeeId);
  }

  @Patch(':id')
  updateTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateTransferTicketDto,
  ) {
    return this.transferService.updateTicket(id, input);
  }

  @Patch(':id/cancel')
  cancelTicket(@Param('id', ParseIntPipe) id: number) {
    return this.transferService.cancelTicket(id);
  }

  @Post(':id/dispatch')
  dispatchTicket(@Param('id', ParseIntPipe) id: number) {
    return this.transferService.dispatchTicket(id);
  }

  @Post(':id/receive')
  @Authorize('ADMIN', 'MANAGER')
  receiveTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.transferService.receiveTicket(
      id,
      identity.employeeId,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }
}
