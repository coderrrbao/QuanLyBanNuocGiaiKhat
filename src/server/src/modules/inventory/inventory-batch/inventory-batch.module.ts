import { Module } from '@nestjs/common';
import { InventoryBatch } from './inventory-batch.js';
import { InventoryBatchController } from './inventory-batch.controller.js';

@Module({
  controllers: [InventoryBatchController],
  providers: [InventoryBatch],
  exports: [InventoryBatch],
})
export class InventoryBatchModule {}
