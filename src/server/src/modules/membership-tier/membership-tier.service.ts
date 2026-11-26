import { Injectable } from '@nestjs/common';
import { CreateMembershipTierDto, UpdateMembershipTierDto } from './membership-tier.dto.js';
import { MembershipTierRepository } from './membership-tier.repository.js';

@Injectable()
export class MembershipTierService {
  constructor(private readonly repository: MembershipTierRepository) {}

  async findAll() {
    return (await this.repository.findAll()).rows;
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  findOne(code: string) {
    return this.repository.getByCode(code);
  }

  create(input: CreateMembershipTierDto) {
    return this.repository.create(input);
  }

  update(code: string, input: UpdateMembershipTierDto) {
    return this.repository.update(code, input);
  }

  delete(code: string) {
    return this.repository.delete(code);
  }
}
