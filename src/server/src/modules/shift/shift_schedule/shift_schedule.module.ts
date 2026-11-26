import { Module } from '@nestjs/common';
import { ShiftScheduleController } from './shift_schedule.controller.js';
import { ShiftScheduleRepository } from './shift_schedule.repository.js';
import { ShiftScheduleService } from './shift_schedule.service.js';

@Module({
  controllers: [ShiftScheduleController],
  providers: [ShiftScheduleService, ShiftScheduleRepository],
})
export class ShiftScheduleModule {}
