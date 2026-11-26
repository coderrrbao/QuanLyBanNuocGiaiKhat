import { Body, Controller, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { getPosIdentity } from '../../common/pos-identity.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderService } from './order.service.js';

@Controller('order')
@Authorize('ADMIN', 'CASHIER', 'BARISTA')
export class OrdersController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  create(@Body() input: CreateOrderDto, @Req() request: Request) {
    const identity = getPosIdentity(request);
    if (identity.roleCode === 'ADMIN') return this.orderService.create(input);

    return this.orderService.create({
      ...input,
      branchId: identity.branchId,
      employeeId: identity.employeeId,
    });
  }
}
