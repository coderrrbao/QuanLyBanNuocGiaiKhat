import { Module } from '@nestjs/common';
import { InventoryAuditDetail } from './inventory-audit-detail.js';
import { InventoryAuditTicket } from './inventory-audit-ticket.js';
import { InventoryAuditController } from './inventory-audit.controller.js';

@Module({
  controllers: [InventoryAuditController],
  providers: [InventoryAuditTicket, InventoryAuditDetail],
})
export class InventoryAuditModule {}
