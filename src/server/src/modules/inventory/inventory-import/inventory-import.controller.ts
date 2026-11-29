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
import { CreateImportTicketDto } from './dto/create-import-ticket.dto.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory-auth.js';
import { InventoryImportTicket } from './inventory-import-ticket.js';

@Controller('inventory')
@Authorize('ADMIN')
export class InventoryImportController {
  constructor(private readonly inventoryImportTicket: InventoryImportTicket) {}

  @Get('import-tickets')
  findImportTickets(@Query('branchId') branchId?: string) {
    if (branchId === undefined) return this.inventoryImportTicket.findImportTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.inventoryImportTicket.findImportTickets(parsedBranchId);
  }

  @Get('import-tickets/:id')
  getImportTicket(@Param('id', ParseIntPipe) id: number) {
    return this.inventoryImportTicket.getImportTicketById(id);
  }

  @Post('import-tickets')
  createImportTicket(
    @Body() input: CreateImportTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.inventoryImportTicket.createImportTicket(
      input,
      identity.employeeId,
      identity.employeeName,
    );
  }

  @Patch('import-tickets/:id')
  updateImportTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateImportTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.inventoryImportTicket.updateImportTicket(
      id,
      input,
      identity.employeeId,
    );
  }

  @Patch('import-tickets/:id/cancel')
  cancelImportTicket(@Param('id', ParseIntPipe) id: number) {
    return this.inventoryImportTicket.cancelImportTicket(id);
  }
}
