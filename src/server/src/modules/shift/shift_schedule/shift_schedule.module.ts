import { Module } from '@nestjs/common';
import { ShiftSchedule } from './shift-schedule.js';
import { ShiftScheduleController } from './shift_schedule.controller.js';

@Module({
  controllers: [ShiftScheduleController],
  providers: [ShiftSchedule],
  exports: [ShiftSchedule],
})
export class ShiftScheduleModule {}
