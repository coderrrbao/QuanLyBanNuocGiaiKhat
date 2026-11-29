import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateMembershipTierDto, UpdateMembershipTierDto } from './membership-tier.dto.js';
import { MembershipTier } from './membership-tier.js';

@Controller('membership-tiers')
@Authorize('ADMIN')
export class MembershipTiersController {
  constructor(private readonly membershipTier: MembershipTier) {}

  @Get()
  findAll() {
    return this.membershipTier.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.membershipTier.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.membershipTier.getByCode(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateMembershipTierDto) {
    return this.membershipTier.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateMembershipTierDto) {
    return this.membershipTier.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.membershipTier.delete(params.code);
  }
}
