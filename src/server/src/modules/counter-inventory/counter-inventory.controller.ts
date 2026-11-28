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
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import { CreateCounterInventoryDeductionDto } from './dto/create-counter-inventory-deduction.dto.js';
import { CreateCounterInventoryExportDto } from './dto/create-counter-inventory-export.dto.js';
import { CounterInventoryQueryDto } from './dto/counter-inventory-query.dto.js';
import { CounterInventoryService } from './counter-inventory.service.js';
import { CounterInventoryAuditService } from './counter-inventory-audit.service.js';
import { CreateCounterAuditTicketDto } from './dto/create-counter-audit-ticket.dto.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory/inventory-auth.js';

@Controller('counter-inventory')
export class CounterInventoryController {
  constructor(
    private readonly counterInventoryService: CounterInventoryService,
    private readonly auditService: CounterInventoryAuditService,
  ) {}

  @Get('audit-tickets')
  @Authorize('ADMIN', 'MANAGER')
  findAuditTickets(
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

  @Get('audit-tickets/:id')
  @Authorize('ADMIN', 'MANAGER')
  getAuditTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.auditService.getTicketById(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post('audit-tickets')
  @Authorize('ADMIN', 'MANAGER')
  createAuditTicket(
    @Body() input: CreateCounterAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    const scopedInput = identity.roleCode === 'MANAGER'
      ? { ...input, branchId: identity.branchId }
      : input;
    return this.auditService.createTicket(scopedInput, identity.employeeId);
  }

  @Patch('audit-tickets/:id')
  @Authorize('ADMIN', 'MANAGER')
  updateAuditTicket(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: CreateCounterAuditTicketDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    const scopedInput = identity.roleCode === 'MANAGER'
      ? { ...input, branchId: identity.branchId }
      : input;
    return this.auditService.updateTicket(scopedInput, id);
  }

  @Post('audit-tickets/:id/confirm')
  @Authorize('ADMIN', 'MANAGER')
  confirmAuditTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.auditService.confirmTicket(
      id,
      identity.employeeId,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Post('audit-tickets/:id/cancel')
  @Authorize('ADMIN', 'MANAGER')
  cancelAuditTicket(
    @Param('id', ParseIntPipe) id: number,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.auditService.cancelTicket(
      id,
      identity.roleCode === 'MANAGER' ? identity.branchId : undefined,
    );
  }

  @Get('stock')
  @Authorize('ADMIN', 'MANAGER', 'STAFF')
  findStock(@Query() query: CounterInventoryQueryDto, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN' || role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      return this.counterInventoryService.findStock(identity.roleCode === 'MANAGER'
        ? { ...query, branchId: identity.branchId ?? undefined }
        : query);
    }
    const identity = getPosIdentity(request);
    return this.counterInventoryService.findStock(identity.roleCode === 'ADMIN'
      ? query
      : { ...query, branchId: identity.branchId });
  }

  @Get('batches')
  @Authorize('ADMIN', 'MANAGER', 'STAFF')
  findBatches(@Query() query: CounterInventoryQueryDto, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'ADMIN' || role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      return this.counterInventoryService.findBatches(identity.roleCode === 'MANAGER'
        ? { ...query, branchId: identity.branchId ?? undefined }
        : query);
    }
    const identity = getPosIdentity(request);
    return this.counterInventoryService.findBatches(identity.roleCode === 'ADMIN'
      ? query
      : { ...query, branchId: identity.branchId });
  }

  @Post('exports')
  @Authorize('ADMIN', 'MANAGER', 'STAFF')
  exportToCounter(@Body() body: CreateCounterInventoryExportDto, @Req() request: AuthenticatedRequest) {
    const role = (request.user as { roleCode?: string } | undefined)?.roleCode?.toUpperCase();
    if (role === 'MANAGER') {
      const identity = getAdminIdentity(request);
      if (identity.branchId === null) {
        throw new BadRequestException('Tài khoản quản lý chưa được gán chi nhánh.');
      }
      return this.counterInventoryService.exportToCounter({
        ...body,
        branchId: identity.branchId,
      });
    }

    const identity = getPosIdentity(request);
    return this.counterInventoryService.exportToCounter(identity.roleCode === 'ADMIN'
      ? body
      : { ...body, branchId: identity.branchId });
  }

  @Post('deductions')
  @Authorize('ADMIN')
  deductStock(@Body() body: CreateCounterInventoryDeductionDto) {
    return this.counterInventoryService.deductStock(body);
  }
}
