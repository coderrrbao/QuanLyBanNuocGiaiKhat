import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateMembershipTierDto, UpdateMembershipTierDto } from './membership-tier.dto.js';
import { MembershipTierService } from './membership-tier.service.js';

@Controller('membership-tiers')
@Authorize('ADMIN')
export class MembershipTiersController {
  constructor(private readonly service: MembershipTierService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.service.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.service.findOne(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateMembershipTierDto) {
    return this.service.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateMembershipTierDto) {
    return this.service.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.service.delete(params.code);
  }
}
