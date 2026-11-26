import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller.js';
import { OrderService } from './order.service.js';
import { OrderRepository } from './order.repository.js';

@Module({
  controllers: [OrdersController],
  providers: [OrderService, OrderRepository],
})
export class OrderModule {}
