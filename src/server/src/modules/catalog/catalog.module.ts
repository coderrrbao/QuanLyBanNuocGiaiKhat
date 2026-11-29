import { Module } from '@nestjs/common';
import { Category } from './category.js';
import { CatalogController } from './catalog.controller.js';
import { Ingredient } from './ingredient.js';
import { Supplier } from './supplier.js';
import { SupplierItem } from './supplier-item.js';

@Module({
  controllers: [CatalogController],
  providers: [Category, Ingredient, Supplier, SupplierItem],
})
export class CatalogModule {}
