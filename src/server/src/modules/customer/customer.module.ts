import { Module } from '@nestjs/common';
import { Customer } from './customer.js';
import { CustomersController } from './customers.controller.js';

@Module({
  controllers: [CustomersController],
  providers: [Customer],
})
export class CustomerModule {}
