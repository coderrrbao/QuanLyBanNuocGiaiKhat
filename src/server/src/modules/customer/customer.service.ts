import { Injectable } from '@nestjs/common';
import { CustomerRepository } from './customer.repository.js';
import { CreateCustomerDto, UpdateCustomerDto } from './customer.dto.js';

@Injectable()
export class CustomerService {
  constructor(private readonly customerRepository: CustomerRepository) {}

  async findAll() {
    return (await this.customerRepository.findAll()).rows;
  }

  getById(id: number) {
    return this.customerRepository.getById(id);
  }

  findOne(phone: string) {
    return this.customerRepository.getByPhone(phone);
  }

  create(input: CreateCustomerDto) {
    return this.customerRepository.create(input);
  }

  update(phone: string, input: UpdateCustomerDto) {
    return this.customerRepository.updateByPhone(phone, input);
  }

  delete(phone: string) {
    return this.customerRepository.deleteByPhone(phone);
  }
}
