import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CloseWorkShiftDto } from './dto/close-work-shift.dto.js';
import type { OpenWorkShiftDto } from './dto/open-work-shift.dto.js';
import type { ResolveWorkShiftDifferenceDto } from './dto/resolve-work-shift-difference.dto.js';
import type { WorkShiftQueryDto } from './dto/work-shift-query.dto.js';
import { ShiftWorkRepository } from './work_shift.repository.js';

@Injectable()
export class ShiftWorkService {
  constructor(private readonly repository: ShiftWorkRepository) {}

  findAll(query: WorkShiftQueryDto) {
    this.validateDateRange(query);
    return this.repository.findAll(query);
  }

  findById(id: number) {
    return this.repository.findById(id);
  }

  findAttendance(id: number) {
    return this.repository.findAttendance(id);
  }

  getCurrentSummary(query: WorkShiftQueryDto) {
    return this.repository.getCurrentSummary(query);
  }

  open(input: OpenWorkShiftDto) {
    return this.repository.open(input, `WS-${randomUUID()}`);
  }

  close(
    id: number,
    input: CloseWorkShiftDto,
    scope?: { branchId: number; employeeId?: number },
  ) {
    return this.repository.close(id, input, scope);
  }

  resolveDifference(
    id: number,
    differenceStatus: ResolveWorkShiftDifferenceDto['differenceStatus'],
    branchId?: number | null,
  ) {
    return this.repository.resolveDifference(id, differenceStatus, branchId);
  }

  private validateDateRange(query: WorkShiftQueryDto) {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
  }
}
