import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { CreateShiftScheduleDto } from './dto/create-shift-schedule.dto.js';
import type { ShiftScheduleQueryDto } from './dto/shift-schedule-query.dto.js';
import type { UpdateShiftScheduleDto } from './dto/update-shift-schedule.dto.js';
import { ShiftScheduleRepository } from './shift_schedule.repository.js';

@Injectable()
export class ShiftScheduleService {
  constructor(private readonly repository: ShiftScheduleRepository) {}

  findAll(query: ShiftScheduleQueryDto) {
    if (query.fromDate && query.toDate && query.fromDate > query.toDate) {
      throw new BadRequestException('fromDate must be on or before toDate.');
    }
    return this.repository.findAll(query);
  }

  findByEmployee(employeeId: number) {
    return this.repository.findByEmployee(employeeId);
  }

  findById(id: number) {
    return this.repository.findById(id);
  }

  create(input: CreateShiftScheduleDto) {
    if (input.startTime === input.endTime) {
      throw new BadRequestException('A scheduled shift must have a non-zero duration.');
    }
    return this.repository.create(input, `SCH-${randomUUID()}`);
  }

  update(id: number, input: UpdateShiftScheduleDto) {
    if (input.startTime !== undefined
      && input.endTime !== undefined
      && input.startTime === input.endTime) {
      throw new BadRequestException('A scheduled shift must have a non-zero duration.');
    }
    return this.repository.update(id, input);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }
}
