import { Module } from '@nestjs/common';
import { CounterInventoryController } from './counter-inventory.controller.js';
import { CounterInventoryRepository } from './counter-inventory.repository.js';
import { CounterInventoryService } from './counter-inventory.service.js';
import { CounterInventoryAuditRepository } from './counter-inventory-audit.repository.js';
import { CounterInventoryAuditService } from './counter-inventory-audit.service.js';

@Module({
  controllers: [CounterInventoryController],
  providers: [
    CounterInventoryService,
    CounterInventoryRepository,
    CounterInventoryAuditService,
    CounterInventoryAuditRepository,
  ],
})
export class CounterInventoryModule {}
