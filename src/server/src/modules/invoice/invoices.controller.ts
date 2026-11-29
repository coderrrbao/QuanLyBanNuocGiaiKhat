import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import { CancelInvoiceDto, InvoiceMutationDto } from './invoice.dto.js';
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory/inventory-auth.js';
import { Invoice } from './invoice.js';

@Controller('invoice')
export class InvoicesController {
  constructor(private readonly invoice: Invoice) {}

  @Get()
  @Authorize('ADMIN', 'MANAGER')
  findAll(
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId: number | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.invoice.findAll(
      identity.roleCode === 'MANAGER' ? (identity.branchId ?? undefined) : branchId,
    );
  }

  @Get('reports/top-products')
  @Authorize('ADMIN')
  findTopProducts(
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.invoice.findTopProducts({ fromDate, toDate });
  }

  @Get('id/:id')
  @Authorize('ADMIN')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.invoice.getById(id);
  }

  @Get('shift/:shiftId')
  @Authorize('ADMIN', 'STAFF')
  findForShift(@Param('shiftId', ParseIntPipe) shiftId: number, @Req() request: Request) {
    const identity = getPosIdentity(request);
    return this.invoice.findForShift(
      shiftId,
      identity.roleCode === 'ADMIN'
        ? undefined
        : { branchId: identity.branchId, employeeId: identity.employeeId },
    );
  }

  @Get(':invoiceCode')
  @Authorize('ADMIN', 'MANAGER', 'STAFF')
  async findByCode(@Param('invoiceCode') invoiceCode: string, @Req() request: Request) {
    const authRequest = request as AuthenticatedRequest;
    const requestRole = authRequest.user && typeof authRequest.user === 'object'
      ? (authRequest.user as { roleCode?: string }).roleCode?.toUpperCase()
      : undefined;
    if (requestRole === 'ADMIN' || requestRole === 'MANAGER') {
      const adminIdentity = getAdminIdentity(request as AuthenticatedRequest);
      if (adminIdentity.roleCode === 'MANAGER') {
        return this.invoice.findOneForManager(invoiceCode, adminIdentity.branchId);
      }
      return this.invoice.getByCode(invoiceCode);
    }
    const identity = getPosIdentity(request);
    return this.invoice.findOneForEmployee(
      invoiceCode,
      identity.branchId,
      identity.employeeId,
    );
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: InvoiceMutationDto) {
    return this.invoice.create(body);
  }

  @Put(':invoiceCode')
  @Authorize('ADMIN', 'MANAGER')
  update(
    @Param('invoiceCode') invoiceCode: string,
    @Body() body: InvoiceMutationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER' && identity.branchId !== null) {
      return this.invoice.updateForManager(invoiceCode, body, identity.branchId);
    }
    return this.invoice.update(invoiceCode, body);
  }

  @Post(':invoiceCode/cancel')
  @Authorize('ADMIN')
  cancel(
    @Param('invoiceCode') invoiceCode: string,
    @Body() body: CancelInvoiceDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.invoice.cancel(
      invoiceCode,
      body.reason,
      identity.employeeId,
      identity.employeeName,
    );
  }

  @Delete(':invoiceCode')
  @Authorize('ADMIN')
  delete(@Param('invoiceCode') invoiceCode: string) {
    return this.invoice.delete(invoiceCode);
  }
}
