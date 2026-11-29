import { Module } from '@nestjs/common';
import { Branch } from './branch.js';
import { BranchesController } from './branches.controller.js';
import { BranchProductPrice } from './branch-product-price.js';

@Module({
  controllers: [BranchesController],
  providers: [Branch, BranchProductPrice],
})
export class BranchModule {}
