import { Module } from '@nestjs/common';
import { ToppingRepository } from './topping.repository.js';
import { ToppingsController } from './toppings.controller.js';
import { ToppingService } from './topping.service.js';

@Module({
  controllers: [ToppingsController],
  providers: [ToppingService, ToppingRepository],
})
export class ToppingModule {}
