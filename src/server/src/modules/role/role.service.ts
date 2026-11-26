import { Injectable } from '@nestjs/common';
import { CreateRoleDto, UpdateRoleDto } from './role.dto.js';
import { RoleRepository } from './role.repository.js';

@Injectable()
export class RoleService {
  constructor(private readonly repository: RoleRepository) {}

  async findAll() {
    return (await this.repository.findAll()).rows;
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  findOne(code: string) {
    return this.repository.getByCode(code);
  }

  create(input: CreateRoleDto) {
    return this.repository.create(input);
  }

  update(code: string, input: UpdateRoleDto) {
    return this.repository.update(code, input);
  }

  delete(code: string) {
    return this.repository.delete(code);
  }
}
