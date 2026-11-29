import { Body, Controller, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { Invoice } from '../invoice/invoice.js';

@Controller('order')
@Authorize('ADMIN', 'STAFF')
export class OrdersController {
  constructor(private readonly invoice: Invoice) {}

  @Post()
  create(@Body() input: CreateOrderDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    if (identity.roleCode === 'ADMIN') return this.invoice.createOrder(input);

    return this.invoice.createOrder({
      ...input,
      branchId: identity.branchId,
      employeeId: identity.employeeId,
    });
  }
}
