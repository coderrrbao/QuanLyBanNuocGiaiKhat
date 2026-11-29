import { Module } from '@nestjs/common';
import { ProductsController } from './products.controller.js';
import { Product } from './product.js';
import { SemiProduct } from './semi-product.js';
import { Recipe } from './recipe.js';
import { RecipeDetail } from './recipe-detail.js';
import { ProductSize } from './product-size.js';
import { ProductAllowedTopping } from './product-allowed-topping.js';

@Module({
  controllers: [ProductsController],
  providers: [
    Product,
    SemiProduct,
    Recipe,
    RecipeDetail,
    ProductSize,
    ProductAllowedTopping,
  ],
})
export class ProductModule {}
