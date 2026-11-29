import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { Authorize } from '../../../common/decorators/authorize.decorator.js';
import { CreateShiftScheduleDto } from './dto/create-shift-schedule.dto.js';
import { ShiftScheduleQueryDto } from './dto/shift-schedule-query.dto.js';
import { UpdateShiftScheduleDto } from './dto/update-shift-schedule.dto.js';
import { ShiftSchedule } from './shift-schedule.js';

@Controller('shift/schedule')
@Authorize('ADMIN')
export class ShiftScheduleController {
  constructor(private readonly schedule: ShiftSchedule) {}

  @Get()
  findAll(@Query() query: ShiftScheduleQueryDto) {
    return this.schedule.findAll(query);
  }

  @Get('employee/:employeeId')
  findByEmployee(@Param('employeeId', ParseIntPipe) employeeId: number) {
    return this.schedule.findByEmployee(employeeId);
  }

  @Get(':id')
  findById(@Param('id', ParseIntPipe) id: number) {
    return this.schedule.findById(id);
  }

  @Post()
  create(@Body() input: CreateShiftScheduleDto) {
    return this.schedule.create(input);
  }

  @Put(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateShiftScheduleDto,
  ) {
    return this.schedule.update(id, input);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.schedule.delete(id);
  }
}
