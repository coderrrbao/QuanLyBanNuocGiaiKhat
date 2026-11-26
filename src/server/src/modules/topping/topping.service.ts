import { Injectable } from '@nestjs/common';
import { CreateToppingDto, UpdateToppingDto } from './topping.dto.js';
import { ToppingRepository } from './topping.repository.js';

@Injectable()
export class ToppingService {
  constructor(private readonly repository: ToppingRepository) {}

  async findAll() {
    return (await this.repository.findAll()).rows;
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  findOne(code: string) {
    return this.repository.getByCode(code);
  }

  create(input: CreateToppingDto) {
    return this.repository.create(input);
  }

  update(code: string, input: UpdateToppingDto) {
    return this.repository.update(code, input);
  }

  delete(code: string) {
    return this.repository.delete(code);
  }
}
