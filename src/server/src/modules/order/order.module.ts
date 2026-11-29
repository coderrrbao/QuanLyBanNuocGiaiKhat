import { Module } from '@nestjs/common';
import { OrdersController } from './orders.controller.js';
import { InvoiceModule } from '../invoice/invoice.module.js';

@Module({
  controllers: [OrdersController],
  imports: [InvoiceModule],
})
export class OrderModule {}
