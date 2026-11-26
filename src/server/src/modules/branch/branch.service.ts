import { Injectable } from '@nestjs/common';
import { BranchRepository } from './branch.repository.js';
import { CreateBranchDto, UpdateBranchDto } from './branch.dto.js';

@Injectable()
export class BranchService {
  constructor(private readonly branchRepository: BranchRepository) {}

  async findAll() {
    return this.branchRepository.findAll();
  }

  getById(id: number) {
    return this.branchRepository.getById(id);
  }

  findOne(code: string) {
    return this.branchRepository.getByCode(code);
  }

  create(input: CreateBranchDto) {
    return this.branchRepository.create(input);
  }

  update(code: string, input: UpdateBranchDto) {
    return this.branchRepository.update(code, input);
  }

  delete(code: string) {
    return this.branchRepository.delete(code);
  }
}
