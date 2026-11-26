import { Injectable } from '@nestjs/common';
import { CreateProductDto, UpdateProductDto } from './product.dto.js';
import { ProductRepository } from './product.repository.js';

@Injectable()
export class ProductService {
  constructor(private readonly repository: ProductRepository) {}

  async findAll() {
    return (await this.repository.findAll()).rows;
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  findOne(code: string) {
    return this.repository.getByCode(code);
  }

  create(input: CreateProductDto) {
    return this.repository.create(input);
  }

  update(code: string, input: UpdateProductDto) {
    return this.repository.update(code, input);
  }

  delete(code: string) {
    return this.repository.delete(code);
  }
}
