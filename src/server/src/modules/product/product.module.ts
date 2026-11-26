import { Module } from '@nestjs/common';
import { ProductRepository } from './product.repository.js';
import { ProductsController } from './products.controller.js';
import { ProductService } from './product.service.js';
import { ProductResourcesController } from './product-resources.controller.js';
import { ProductResourcesRepository } from './product-resources.repository.js';
import { ProductResourcesService } from './product-resources.service.js';

@Module({
  controllers: [ProductsController, ProductResourcesController],
  providers: [
    ProductService,
    ProductRepository,
    ProductResourcesService,
    ProductResourcesRepository,
  ],
})
export class ProductModule {}
