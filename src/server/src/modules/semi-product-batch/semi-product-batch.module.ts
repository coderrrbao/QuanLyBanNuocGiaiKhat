import { Module } from '@nestjs/common';
import { SemiProductBatchController } from './semi-product-batch.controller.js';
import { SemiProductBatchRepository } from './semi-product-batch.repository.js';
import { SemiProductBatchService } from './semi-product-batch.service.js';

@Module({
  controllers: [SemiProductBatchController],
  providers: [SemiProductBatchService, SemiProductBatchRepository],
})
export class SemiProductBatchModule {}
