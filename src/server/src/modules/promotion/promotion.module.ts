import { Module } from '@nestjs/common';
import { PromotionRepository } from './promotion.repository.js';
import { PromotionsController } from './promotions.controller.js';
import { PromotionService } from './promotion.service.js';

@Module({
  controllers: [PromotionsController],
  providers: [PromotionService, PromotionRepository],
  exports: [PromotionService, PromotionRepository],
})
export class PromotionModule {}