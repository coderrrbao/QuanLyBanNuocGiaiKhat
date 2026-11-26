import { Injectable } from '@nestjs/common';
import { CreateUserDto, UpdateUserDto } from './user.dto.js';
import { UserRepository } from './user.repository.js';

@Injectable()
export class UserService {
  constructor(private readonly repository: UserRepository) {}

  findAll() {
    return this.repository.findAll();
  }

  getById(id: number) {
    return this.repository.getById(id);
  }

  create(input: CreateUserDto) {
    return this.repository.create(input);
  }

  update(id: number, input: UpdateUserDto) {
    return this.repository.update(id, input);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }

  findAuditLogs(branchId?: number) {
    return this.repository.findAuditLogs(branchId);
  }

  updateAuditLogStatus(logId: number, status: 'VERIFIED' | 'SUSPICIOUS' | 'LOCKED', employeeId?: number) {
    return this.repository.updateAuditLogStatus(logId, status, employeeId);
  }
}
