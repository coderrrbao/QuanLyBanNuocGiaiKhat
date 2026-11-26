import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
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
  findTickets(@Query('branchId') branchId?: string) {
    if (branchId === undefined) return this.transferService.findTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.transferService.findTickets(parsedBranchId);
  }

  @Get(':id')
  getTicket(@Param('id', ParseIntPipe) id: number) {
    return this.transferService.getTicketById(id);
  }

  @Post()
  createTicket(
    @Body() input: CreateTransferTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { employeeId } = getAdminIdentity(request);
    return this.transferService.createTicket(input, employeeId);
  }

  @Post(':id/dispatch')
  dispatchTicket(@Param('id', ParseIntPipe) id: number) {
    return this.transferService.dispatchTicket(id);
  }

  @Post(':id/receive')
  receiveTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const { employeeId } = getAdminIdentity(request);
    return this.transferService.receiveTicket(id, employeeId);
  }
}
