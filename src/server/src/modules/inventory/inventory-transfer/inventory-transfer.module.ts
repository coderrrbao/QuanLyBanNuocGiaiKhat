import { Module } from '@nestjs/common';
import { InventoryTransferController } from './inventory-transfer.controller.js';
import { InventoryTransferDetail } from './inventory-transfer-detail.js';
import { InventoryTransferTicket } from './inventory-transfer-ticket.js';

@Module({
  controllers: [InventoryTransferController],
  providers: [InventoryTransferTicket, InventoryTransferDetail],
})
export class InventoryTransferModule {}
