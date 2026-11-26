import { Module } from '@nestjs/common';
import { InventoryBatchModule } from '../inventory-batch/inventory-batch.module.js';
import { InventoryImportController } from './inventory-import.controller.js';
import { InventoryImportRepository } from './inventory-import.repository.js';
import { InventoryImportService } from './inventory-import.service.js';

@Module({
  imports: [InventoryBatchModule],
  controllers: [InventoryImportController],
  providers: [InventoryImportService, InventoryImportRepository],
})
export class InventoryImportModule {}
