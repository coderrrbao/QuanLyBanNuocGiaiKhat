import { Injectable } from '@nestjs/common';
import type {
  CreateBranchProductPriceDto,
  UpdateBranchProductPriceDto,
} from './branch-product-price.dto.js';
import { BranchProductPriceRepository } from './branch-product-price.repository.js';

@Injectable()
export class BranchProductPriceService {
  constructor(private readonly repository: BranchProductPriceRepository) {}

  findAll() { return this.repository.findAll(); }
  getById(id: number) { return this.repository.getById(id); }
  create(input: CreateBranchProductPriceDto) { return this.repository.create(input); }
  update(id: number, input: UpdateBranchProductPriceDto) {
    return this.repository.update(id, input);
  }
  delete(id: number) { return this.repository.delete(id); }
}
