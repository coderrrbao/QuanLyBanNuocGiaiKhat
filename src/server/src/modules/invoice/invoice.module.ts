import { Module } from '@nestjs/common';
import { InvoiceRepository } from './invoice.repository.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoiceService } from './invoice.service.js';

@Module({
  controllers: [InvoicesController],
  providers: [InvoiceService, InvoiceRepository],
})
export class InvoiceModule {}
