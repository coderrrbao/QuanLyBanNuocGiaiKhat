import { Body, Controller, Delete, Get, Param, ParseIntPipe, Post, Put } from '@nestjs/common';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { CreateProductDto, UpdateProductDto } from './product.dto.js';
import { ProductService } from './product.service.js';

@Controller('product')
@Authorize('ADMIN')
export class ProductsController {
  constructor(private readonly productService: ProductService) {}

  @Get()
  @Authorize('ADMIN', 'STAFF')
  findAll() {
    return this.productService.findAll();
  }

  @Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
    return this.productService.getById(id);
  }

  @Get(':code')
  findByCode(@Param() params: CodeParamsDto) {
    return this.productService.findOne(params.code);
  }

  @Post()
  @Authorize('ADMIN')
  create(@Body() body: CreateProductDto) {
    return this.productService.create(body);
  }

  @Put(':code')
  @Authorize('ADMIN')
  update(@Param() params: CodeParamsDto, @Body() body: UpdateProductDto) {
    return this.productService.update(params.code, body);
  }

  @Delete(':code')
  @Authorize('ADMIN')
  delete(@Param() params: CodeParamsDto) {
    return this.productService.delete(params.code);
  }
}
