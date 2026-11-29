import { Module } from '@nestjs/common';
import { CounterInventoryEntity } from './counter-inventory.entity.js';
import { CounterInventoryAuditTicketEntity } from './counter-inventory-audit-ticket.entity.js';

@Module({
  controllers: [CounterInventoryEntity, CounterInventoryAuditTicketEntity],
})
export class CounterInventoryModule {}
