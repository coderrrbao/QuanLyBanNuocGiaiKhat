import { Module } from '@nestjs/common';
import { WorkShift } from './work-shift.js';
import { ShiftWorkController } from './work_shift.controller.js';

@Module({
  controllers: [ShiftWorkController],
  providers: [WorkShift],
})
export class ShiftWorkModule {}
