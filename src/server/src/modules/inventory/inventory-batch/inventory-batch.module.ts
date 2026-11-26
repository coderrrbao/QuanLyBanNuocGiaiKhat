import { Module } from '@nestjs/common';
import { InventoryBatchController } from './inventory-batch.controller.js';
import { InventoryBatchRepository } from './inventory-batch.repository.js';
import { InventoryBatchService } from './inventory-batch.service.js';

@Module({
  controllers: [InventoryBatchController],
  providers: [InventoryBatchService, InventoryBatchRepository],
  exports: [InventoryBatchService],
})
export class InventoryBatchModule {}
