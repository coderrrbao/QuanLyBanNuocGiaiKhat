import { Module } from '@nestjs/common';
import { Invoice } from './invoice.js';
import { InvoicesController } from './invoices.controller.js';

@Module({
  controllers: [InvoicesController],
  providers: [Invoice],
  exports: [Invoice],
})
export class InvoiceModule {}
