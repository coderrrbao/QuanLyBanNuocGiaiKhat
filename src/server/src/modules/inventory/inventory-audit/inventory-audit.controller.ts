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
    if (identity.roleCode === 'MANAGER') return this.auditService.findTickets(identity.branchId);
    if (branchId === undefined) return this.auditService.findTickets();
    const parsedBranchId = Number(branchId);
    if (!Number.isInteger(parsedBranchId) || parsedBranchId < 1) {
      throw new BadRequestException('branchId must be a positive integer.');
    }
    return this.auditService.findTickets(parsedBranchId);
  }

  @Get(':id')
  getTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.auditService.getTicketById(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post()
  createTicket(
    @Body() input: CreateAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    const scopedInput = identity.roleCode === 'MANAGER'
      ? { ...input, branchId: identity.branchId }
      : input;
    return this.auditService.createTicket(scopedInput, identity.employeeId);
  }

  @Patch(':id')
  updateTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    const scopedInput = identity.roleCode === 'MANAGER'
      ? { ...input, branchId: identity.branchId }
      : input;
    return this.auditService.updateTicket(
      id,
      scopedInput,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post(':id/confirm')
  confirmTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: ConfirmAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.auditService.confirmTicket(
      id,
      identity.employeeId,
      input.note,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post(':id/cancel')
  cancelTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.auditService.cancelTicket(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }
}
