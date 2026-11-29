import { Module } from '@nestjs/common';
import { Topping } from './topping.js';
import { ToppingsController } from './toppings.controller.js';

@Module({
  controllers: [ToppingsController],
  providers: [Topping],
})
export class ToppingModule {}
