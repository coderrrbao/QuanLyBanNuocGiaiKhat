import { Injectable } from '@nestjs/common';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrderRepository } from './order.repository.js';

@Injectable()
export class OrderService {
  constructor(private readonly repository: OrderRepository) {}

  create(input: CreateOrderDto) {
    return this.repository.create(input);
  }
}
