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
  CreateIngredientDto,
  CreateSupplierDto,
  CreateSupplierItemDto,
  UpdateIngredientDto,
  UpdateSupplierDto,
  UpdateSupplierItemDto,
} from './catalog.dto.js';
import { CatalogService } from './catalog.service.js';

@Controller('catalog')
@Authorize('ADMIN')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Get('categories')
  findCategories() {
    return this.catalogService.findCategories();
  }

  @Get('ingredients')
  findIngredients() {
    return this.catalogService.findIngredients();
  }

  @Get('ingredients/:id')
  getIngredient(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.getIngredientById(id);
  }

  @Post('ingredients')
  createIngredient(@Body() input: CreateIngredientDto) {
    return this.catalogService.createIngredient(input);
  }

  @Patch('ingredients/:id')
  updateIngredient(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateIngredientDto,
  ) {
    return this.catalogService.updateIngredient(id, input);
  }

  @Delete('ingredients/:id')
  deleteIngredient(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.deleteIngredient(id);
  }

  @Get('suppliers')
  findSuppliers() {
    return this.catalogService.findSuppliers();
  }

  @Get('suppliers/:id')
  getSupplier(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.getSupplierById(id);
  }

  @Post('suppliers')
  createSupplier(@Body() input: CreateSupplierDto) {
    return this.catalogService.createSupplier(input);
  }

  @Patch('suppliers/:id')
  updateSupplier(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSupplierDto,
  ) {
    return this.catalogService.updateSupplier(id, input);
  }

  @Delete('suppliers/:id')
  deleteSupplier(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.deleteSupplier(id);
  }

  @Get('supplier-items')
  findSupplierItems() {
    return this.catalogService.findSupplierItems();
  }

  @Get('supplier-items/:id')
  getSupplierItem(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.getSupplierItemById(id);
  }

  @Post('supplier-items')
  createSupplierItem(@Body() input: CreateSupplierItemDto) {
    return this.catalogService.createSupplierItem(input);
  }

  @Patch('supplier-items/:id')
  updateSupplierItem(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSupplierItemDto,
  ) {
    return this.catalogService.updateSupplierItem(id, input);
  }

  @Delete('supplier-items/:id')
  deleteSupplierItem(@Param('id', ParseIntPipe) id: number) {
    return this.catalogService.deleteSupplierItem(id);
  }
}
