import { Injectable } from '@nestjs/common';
import type { CreateCounterInventoryDeductionDto } from './dto/create-counter-inventory-deduction.dto.js';
import type { CreateCounterInventoryExportDto } from './dto/create-counter-inventory-export.dto.js';
import type { CounterInventoryQueryDto } from './dto/counter-inventory-query.dto.js';
import { CounterInventoryRepository } from './counter-inventory.repository.js';

@Injectable()
export class CounterInventoryService {
  constructor(private readonly repository: CounterInventoryRepository) {}

  findStock(query: CounterInventoryQueryDto) {
    return this.repository.findStock(query);
  }

  findBatches(query: CounterInventoryQueryDto) {
    return this.repository.findBatches(query);
  }

  exportToCounter(input: CreateCounterInventoryExportDto) {
    return this.repository.exportToCounter({
      branchId: input.branchId,
      itemType: input.itemType,
      itemId: input.itemId,
      quantity: input.quantity,
    });
  }

  deductStock(input: CreateCounterInventoryDeductionDto) {
    return this.repository.deductStock(input);
  }
}
