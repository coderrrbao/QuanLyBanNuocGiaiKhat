import { Module } from '@nestjs/common';
import { SemiProductBatch } from './semi-product-batch.js';
import { SemiProductBatchController } from './semi-product-batch.controller.js';

@Module({
  controllers: [SemiProductBatchController],
  providers: [SemiProductBatch],
})
export class SemiProductBatchModule {}
