import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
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
import {
  getAdminIdentity,
  type AuthenticatedRequest,
} from '../inventory/inventory-auth.js';
import { InvoiceService } from './invoice.service.js';

@Controller('invoice')
export class InvoicesController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Get()
  @Authorize('ADMIN', 'MANAGER')
  findAll(
    @Query('branchId', new ParseIntPipe({ optional: true })) branchId: number | undefined,
    @Req() request: AuthenticatedRequest,
  ) {
    const identity = getAdminIdentity(request);
    return this.invoiceService.findAll(
      identity.roleCode === 'MANAGER' ? (identity.branchId ?? undefined) : branchId,
    );
  }

  @Get('reports/top-products')
  @Authorize('ADMIN')
  findTopProducts(
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    const isDate = (value: string | undefined) =>
      value === undefined || /^\d{4}-\d{2}-\d{2}$/.test(value);
    if (!isDate(fromDate) || !isDate(toDate)) {
      throw new BadRequestException('fromDate and toDate must use YYYY-MM-DD format.');
    }
    if (fromDate && toDate && fromDate > toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
    return this.invoiceService.findTopProducts({ fromDate, toDate });
  }

  @Get('id/:id')
  @Authorize('ADMIN')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.invoiceService.getById(id);
  }

  @Get('shift/:shiftId')
  @Authorize('ADMIN', 'STAFF')
  findForShift(@Param('shiftId', ParseIntPipe) shiftId: number, @Req() request: Request) {
    const identity = getPosIdentity(request);
    return this.invoiceService.findForShift(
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
      const invoice = await this.invoiceService.findOne(invoiceCode);
      if (
        adminIdentity.roleCode === 'MANAGER'
        && adminIdentity.branchId !== null
        && invoice.branchId !== adminIdentity.branchId
      ) {
        throw new NotFoundException('Invoice not found.');
      }
      return invoice;
    }
    const identity = getPosIdentity(request);
    const invoice = await this.invoiceService.findOne(invoiceCode);
    if (
      identity.roleCode !== 'ADMIN'
      && (invoice.branchId !== identity.branchId || invoice.employeeId !== identity.employeeId)
    ) {
      throw new NotFoundException('Invoice not found.');
    }
    return invoice;
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: Record<string, unknown>) {
    return this.invoiceService.create(body);
  }

  @Put(':invoiceCode')
  @Authorize('ADMIN', 'MANAGER')
  update(
    @Param('invoiceCode') invoiceCode: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    if (String(body.processingStatus ?? '').toLowerCase() === 'cancelled') {
      throw new BadRequestException('Hãy hủy hóa đơn qua chức năng Hủy đơn để hoàn kho tự động.');
    }
    const identity = getAdminIdentity(request);
    if (identity.roleCode === 'MANAGER' && identity.branchId !== null) {
      return this.invoiceService.findOne(invoiceCode).then((invoice) => {
        if (invoice.branchId !== identity.branchId) {
          throw new NotFoundException('Invoice not found.');
        }
        return this.invoiceService.update(invoiceCode, body);
      });
    }
    return this.invoiceService.update(invoiceCode, body);
  }

  @Post(':invoiceCode/cancel')
  @Authorize('ADMIN')
  cancel(
    @Param('invoiceCode') invoiceCode: string,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    if (typeof body.reason !== 'string' || !body.reason.trim()) {
      throw new BadRequestException('Vui lòng cung cấp lý do hủy hóa đơn.');
    }
    const identity = getAdminIdentity(request);
    return this.invoiceService.cancel(
      invoiceCode,
      body.reason.trim(),
      identity.employeeId,
      identity.employeeName,
    );
  }

  @Delete(':invoiceCode')
  @Authorize('ADMIN')
  delete(@Param('invoiceCode') invoiceCode: string) {
    return this.invoiceService.delete(invoiceCode);
  }
}
