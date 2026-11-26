import { Module } from '@nestjs/common';
import { ShiftWorkController } from './work_shift.controller.js';
import { ShiftWorkRepository } from './work_shift.repository.js';
import { ShiftWorkService } from './work_shift.service.js';

@Module({
  controllers: [ShiftWorkController],
  providers: [ShiftWorkService, ShiftWorkRepository],
})
export class ShiftWorkModule {}
