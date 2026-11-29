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
  CreateSupplierWithItemsDto,
  CreateSupplierItemDto,
  UpdateIngredientDto,
  UpdateSupplierDto,
  UpdateSupplierWithItemsDto,
  UpdateSupplierItemDto,
} from './catalog.dto.js';
import { Category } from './category.js';
import { Ingredient } from './ingredient.js';
import { Supplier } from './supplier.js';
import { SupplierItem } from './supplier-item.js';

@Controller('catalog')
@Authorize('ADMIN')
export class CatalogController {
  constructor(
    private readonly category: Category,
    private readonly ingredient: Ingredient,
    private readonly supplier: Supplier,
    private readonly supplierItem: SupplierItem,
  ) {}

  @Get('categories')
  findCategories() {
    return this.category.findCategories();
  }

  @Get('ingredients')
  findIngredients() {
    return this.ingredient.findAll();
  }

  @Get('ingredients/:id')
  getIngredient(@Param('id', ParseIntPipe) id: number) {
    return this.ingredient.getById(id);
  }

  @Post('ingredients')
  createIngredient(@Body() input: CreateIngredientDto) {
    return this.ingredient.create(input);
  }

  @Patch('ingredients/:id')
  updateIngredient(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateIngredientDto,
  ) {
    return this.ingredient.update(id, input);
  }

  @Delete('ingredients/:id')
  deleteIngredient(@Param('id', ParseIntPipe) id: number) {
    return this.ingredient.delete(id);
  }

  @Get('suppliers')
  findSuppliers() {
    return this.supplier.findAll();
  }

  @Get('suppliers/:id')
  getSupplier(@Param('id', ParseIntPipe) id: number) {
    return this.supplier.getById(id);
  }

  @Post('suppliers')
  createSupplier(@Body() input: CreateSupplierDto) {
    return this.supplier.create(input);
  }

  @Post('suppliers/with-items')
  saveSupplierWithItems(@Body() input: CreateSupplierWithItemsDto) {
    return this.supplier.saveWithItems(null, input, input.items);
  }

  @Patch('suppliers/:id')
  updateSupplier(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSupplierDto,
  ) {
    return this.supplier.update(id, input);
  }

  @Patch('suppliers/:id/with-items')
  updateSupplierWithItems(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSupplierWithItemsDto,
  ) {
    return this.supplier.saveWithItems(id, input, input.items);
  }

  @Delete('suppliers/:id')
  deleteSupplier(@Param('id', ParseIntPipe) id: number) {
    return this.supplier.delete(id);
  }

  @Get('supplier-items')
  findSupplierItems() {
    return this.supplierItem.findAll();
  }

  @Get('supplier-items/:id')
  getSupplierItem(@Param('id', ParseIntPipe) id: number) {
    return this.supplierItem.getById(id);
  }

  @Post('supplier-items')
  createSupplierItem(@Body() input: CreateSupplierItemDto) {
    return this.supplierItem.create(input);
  }

  @Patch('supplier-items/:id')
  updateSupplierItem(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSupplierItemDto,
  ) {
    return this.supplierItem.update(id, input);
  }

  @Delete('supplier-items/:id')
  deleteSupplierItem(@Param('id', ParseIntPipe) id: number) {
    return this.supplierItem.delete(id);
  }
}
