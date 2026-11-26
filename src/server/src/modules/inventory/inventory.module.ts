import { Module } from '@nestjs/common';
import { InventoryBatchModule } from './inventory-batch/inventory-batch.module.js';
import { InventoryImportModule } from './inventory-import/inventory-import.module.js';
import { InventoryDisposalModule } from './inventory-disposal/inventory-disposal.module.js';
import { InventoryAuditModule } from './inventory-audit/inventory-audit.module.js';
import { InventoryTransferModule } from './inventory-transfer/inventory-transfer.module.js';

@Module({
  imports: [
    InventoryBatchModule,
    InventoryImportModule,
    InventoryDisposalModule,
    InventoryAuditModule,
    InventoryTransferModule,
  ],
})
export class InventoryModule {}
