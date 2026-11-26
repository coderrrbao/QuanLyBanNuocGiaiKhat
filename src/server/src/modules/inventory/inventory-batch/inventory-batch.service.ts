import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateImportBatchDto } from './dto/create-batch.dto.js';
import type { UpdateBatchStockDto } from './dto/update-batch-stock.dto.js';
import type {
  InventoryBatchQueryDto,
  InventoryStockQueryDto,
} from './dto/batch.dto.js';
import { InventoryBatchRepository } from './inventory-batch.repository.js';

@Injectable()
export class InventoryBatchService {
  constructor(private readonly repository: InventoryBatchRepository) {}

  findStock(query: InventoryStockQueryDto) {
    return this.repository.findStock(query);
  }

  findBatches(query: InventoryBatchQueryDto) {
    return this.repository.findBatches(query);
  }

  createBatches(
    input: CreateImportBatchDto[],
    defaultImportDate: string,
  ) {
    return input.map((batch) => {
      const hasIngredient = batch.ingredientId != null;
      const hasProduct = batch.productId != null;
      const targetMatches = batch.itemType === 'INGREDIENT'
        ? hasIngredient && !hasProduct
        : hasProduct && !hasIngredient;

      if (!targetMatches) {
        throw new BadRequestException(
          'Each import batch must reference exactly one ingredient or product matching its item type.',
        );
      }

      const importDate = batch.importDate ?? defaultImportDate;
      if (
        batch.expiryDate < importDate
        || (batch.manufacturedDate !== undefined
          && batch.manufacturedDate !== null
          && (
            batch.manufacturedDate > batch.expiryDate
            || batch.manufacturedDate > importDate
          ))
      ) {
        throw new BadRequestException(
          'Batch dates must satisfy manufactured date <= import date <= expiry date.',
        );
      }

      return {
        ...batch,
        importDate,
        batchCode: `LOT-${randomUUID()}`,
      };
    });
  }

  deductStock(input: {
    branchId: number;
    itemType: 'INGREDIENT' | 'PRODUCT';
    itemId: number;
    quantity: number;
  }) {
    return this.repository.deductStock(input);
  }

  returnStock(input: {
    branchId: number;
    batchId: number;
    quantity: number;
  }) {
    return this.repository.returnStock(input);
  }

  adjustStock(input: {
    branchId: number;
    batchId: number;
    stock: UpdateBatchStockDto;
  }) {
    return this.repository.adjustStock({
      branchId: input.branchId,
      batchId: input.batchId,
      physicalQuantity: input.stock.physicalQuantity,
    });
  }

  disposeStock(
    branchId: number,
    details: Array<{ batchId: number; quantity: number }>,
  ) {
    return this.repository.disposeStock(branchId, details);
  }
}
