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
import { ConfirmAuditTicketDto } from './dto/confirm-audit-ticket.dto.js';
import { CreateAuditTicketDto } from './dto/create-audit-ticket.dto.js';
import { InventoryAuditService } from './inventory-audit.service.js';

@Controller('inventory/audit-tickets')
@Authorize('ADMIN', 'MANAGER')
export class InventoryAuditController {
  constructor(private readonly auditService: InventoryAuditService) {}

  @Get()
  findTickets(
    @Query('branchId') branchId: string | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER') return this.auditService.findTickets(identity.branchId ?? undefined);
    if (branchId === undefined) return this.auditService.findTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.auditService.findTickets(parsedBranchId);
  }

  @Get(':id')
  getTicket(@Param('id', ParseIntPipe) id: number) {
    return this.auditService.getTicketById(id);
  }

  @Post()
  createTicket(
    @Body() input: CreateAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { employeeId } = getAdminIdentity(request);
    return this.auditService.createTicket(input, employeeId);
  }

  @Post(':id/confirm')
  confirmTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: ConfirmAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { employeeId } = getAdminIdentity(request);
    return this.auditService.confirmTicket(id, employeeId, input.note);
  }
}
