import { Module } from '@nestjs/common';
import { Promotion } from './promotion.js';
import { PromotionsController } from './promotions.controller.js';

@Module({
  controllers: [PromotionsController],
  providers: [Promotion],
  exports: [Promotion],
})
export class PromotionModule {}