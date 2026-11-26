import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import {
  CreateBranchProductPriceDto,
  UpdateBranchProductPriceDto,
} from './branch-product-price.dto.js';
import { BranchProductPriceService } from './branch-product-price.service.js';

@Controller('branch/resources/product-prices')
@Authorize('ADMIN')
export class BranchProductPriceController {
  constructor(private readonly service: BranchProductPriceService) {}

  @Get()
  findAll() {
    return this.service.findAll();
  }

  @Get(':id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.service.getById(id);
  }

  @Post()
  create(@Body() input: CreateBranchProductPriceDto) {
    return this.service.create(input);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateBranchProductPriceDto,
  ) {
    return this.service.update(id, input);
  }

  @Delete(':id')
  delete(@Param('id', ParseIntPipe) id: number) {
    return this.service.delete(id);
  }
}
