import { Module } from '@nestjs/common';
import { ShiftScheduleModule } from './shift_schedule/shift_schedule.module.js';
import { ShiftWorkModule } from './work_shift/work_shift.module.js';

@Module({
  imports: [ShiftScheduleModule, ShiftWorkModule],
})
export class ShiftModule {}
