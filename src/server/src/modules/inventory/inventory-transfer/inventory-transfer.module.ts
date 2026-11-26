import { Module } from '@nestjs/common';
import { InventoryTransferController } from './inventory-transfer.controller.js';
import { InventoryTransferRepository } from './inventory-transfer.repository.js';
import { InventoryTransferService } from './inventory-transfer.service.js';

@Module({
  controllers: [InventoryTransferController],
  providers: [InventoryTransferService, InventoryTransferRepository],
})
export class InventoryTransferModule {}
