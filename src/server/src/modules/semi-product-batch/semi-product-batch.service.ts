import { Injectable } from '@nestjs/common';
import type {
  CreateSemiProductBatchDto,
  DisposeSemiProductBatchDto,
  SemiProductBatchQueryDto,
  UpdateSemiProductBatchDto,
  UpdateSemiProductBatchRemainingDto,
} from './semi-product-batch.dto.js';
import { SemiProductBatchRepository } from './semi-product-batch.repository.js';

@Injectable()
export class SemiProductBatchService {
  constructor(private readonly repository: SemiProductBatchRepository) {}

  findCatalog() {
    return this.repository.findCatalog();
  }

  findBatches(branchId: number, query: SemiProductBatchQueryDto) {
    return this.repository.findBatches(branchId, query);
  }

  getBatchById(batchId: number, branchId: number) {
    return this.repository.getBatchById(batchId, branchId);
  }

  create(input: CreateSemiProductBatchDto, identity: { employeeId: number; branchId: number }) {
    return this.repository.create(input, identity);
  }

  update(
    batchId: number,
    input: UpdateSemiProductBatchDto,
    identity: { employeeId: number; branchId: number },
  ) {
    return this.repository.update(batchId, input, identity);
  }

  updateRemaining(
    batchId: number,
    input: UpdateSemiProductBatchRemainingDto,
    identity: { employeeId: number; branchId: number },
  ) {
    return this.repository.updateRemaining(batchId, input, identity);
  }

  dispose(
    batchId: number,
    input: DisposeSemiProductBatchDto,
    identity: { employeeId: number; branchId: number },
  ) {
    return this.repository.dispose(batchId, input, identity);
  }
}
