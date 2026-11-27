import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateToppingDto, UpdateToppingDto } from './topping.dto.js';
import { ToppingService } from './topping.service.js';

@Controller('topping')
@Authorize('ADMIN')
export class ToppingsController {
  constructor(private readonly toppingService: ToppingService) {}

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateToppingDto) {
    return this.toppingService.create(body);
  }

  @Get()
  @Authorize('ADMIN', 'STAFF')
  findAll() {
    return this.toppingService.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.toppingService.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.toppingService.findOne(params.code);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateToppingDto) {
    return this.toppingService.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.toppingService.delete(params.code);
  }
}
