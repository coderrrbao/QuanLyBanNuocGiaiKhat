import { Module } from '@nestjs/common';
import { InventoryDisposalDetail } from './inventory-disposal-detail.js';
import { InventoryDisposalTicket } from './inventory-disposal-ticket.js';
import { InventoryDisposalController } from './inventory-disposal.controller.js';

@Module({
  controllers: [InventoryDisposalController],
  providers: [InventoryDisposalTicket, InventoryDisposalDetail],
})
export class InventoryDisposalModule {}
