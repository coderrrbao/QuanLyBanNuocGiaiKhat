import { Module } from '@nestjs/common';
import { CounterInventoryController } from './counter-inventory.controller.js';
import { CounterInventoryRepository } from './counter-inventory.repository.js';
import { CounterInventoryService } from './counter-inventory.service.js';

@Module({
  controllers: [CounterInventoryController],
  providers: [CounterInventoryService, CounterInventoryRepository],
})
export class CounterInventoryModule {}
