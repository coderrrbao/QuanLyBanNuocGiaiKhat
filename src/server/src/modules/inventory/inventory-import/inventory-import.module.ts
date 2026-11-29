import { Module } from '@nestjs/common';
import { InventoryBatchModule } from '../inventory-batch/inventory-batch.module.js';
import { InventoryImportController } from './inventory-import.controller.js';
import { InventoryImportTicket } from './inventory-import-ticket.js';

@Module({
  imports: [InventoryBatchModule],
  controllers: [InventoryImportController],
  providers: [InventoryImportTicket],
})
export class InventoryImportModule {}
