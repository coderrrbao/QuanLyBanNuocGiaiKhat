import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { BranchService } from './branch.service.js';
import { CreateBranchDto, UpdateBranchDto } from './branch.dto.js';

@Controller('branch')
export class BranchesController {
  constructor(private readonly branchService: BranchService) {}

  @Get()
  findAll() {
    return this.branchService.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.branchService.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.branchService.findOne(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateBranchDto) {
    return this.branchService.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateBranchDto) {
    return this.branchService.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.branchService.delete(params.code);
  }
}
