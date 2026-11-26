import { Module } from '@nestjs/common';
import { CustomerRepository } from './customer.repository.js';
import { CustomersController } from './customers.controller.js';
import { CustomerService } from './customer.service.js';

@Module({
  controllers: [CustomersController],
  providers: [CustomerService, CustomerRepository],
})
export class CustomerModule {}
