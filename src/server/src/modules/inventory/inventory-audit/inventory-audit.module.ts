import { Module } from '@nestjs/common';
import { InventoryAuditController } from './inventory-audit.controller.js';
import { InventoryAuditRepository } from './inventory-audit.repository.js';
import { InventoryAuditService } from './inventory-audit.service.js';

@Module({
  controllers: [InventoryAuditController],
  providers: [InventoryAuditService, InventoryAuditRepository],
})
export class InventoryAuditModule {}
