import { Module } from '@nestjs/common';
import { BranchRepository } from './branch.repository.js';
import { BranchesController } from './branches.controller.js';
import { BranchService } from './branch.service.js';
import { BranchProductPriceController } from './branch-product-price.controller.js';
import { BranchProductPriceRepository } from './branch-product-price.repository.js';
import { BranchProductPriceService } from './branch-product-price.service.js';

@Module({
  controllers: [BranchesController, BranchProductPriceController],
  providers: [
    BranchService,
    BranchRepository,
    BranchProductPriceService,
    BranchProductPriceRepository,
  ],
})
export class BranchModule {}
