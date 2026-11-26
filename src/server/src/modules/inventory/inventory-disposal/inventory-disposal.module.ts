import { Module } from '@nestjs/common';
import { InventoryDisposalController } from './inventory-disposal.controller.js';
import { InventoryDisposalRepository } from './inventory-disposal.repository.js';
import { InventoryDisposalService } from './inventory-disposal.service.js';

@Module({
  controllers: [InventoryDisposalController],
  providers: [InventoryDisposalService, InventoryDisposalRepository],
})
export class InventoryDisposalModule {}
