import {
  BadRequestException,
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
  CreateAllowedToppingDto,
  CreateProductSizeDto,
  CreateRecipeDetailDto,
  CreateRecipeDto,
  CreateSemiProductDto,
  UpdateProductSizeDto,
  UpdateRecipeDetailDto,
  UpdateRecipeDto,
  UpdateSemiProductDto,
} from './product-resources.dto.js';
import { ProductResourcesService } from './product-resources.service.js';

function parseAllowedToppingId(id: string) {
  const [productText, toppingText, ...extra] = id.split(',');
  const productId = Number(productText);
  const toppingId = Number(toppingText);
  if (
    extra.length > 0
    || !Number.isInteger(productId)
    || productId < 1
    || !Number.isInteger(toppingId)
    || toppingId < 1
  ) {
    throw new BadRequestException('Allowed topping id must be formatted as "productId,toppingId".');
  }
  return { productId, toppingId };
}

@Controller('product/resources')
export class ProductResourcesController {
  constructor(private readonly service: ProductResourcesService) {}

  @Get('allowed-toppings')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  findAllowedToppings() {
    return this.service.findAllowedToppings();
  }

  @Get('allowed-toppings/:id')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  getAllowedTopping(@Param('id') id: string) {
    const key = parseAllowedToppingId(id);
    return this.service.getAllowedTopping(key.productId, key.toppingId);
  }

  @Post('allowed-toppings')
  @Authorize('ADMIN')
  createAllowedTopping(@Body() input: CreateAllowedToppingDto) {
    return this.service.createAllowedTopping(input);
  }

  @Patch('allowed-toppings/:id')
  @Authorize('ADMIN')
  updateAllowedTopping(
    @Param('id') id: string,
    @Body() input: CreateAllowedToppingDto,
  ) {
    const key = parseAllowedToppingId(id);
    return this.service.updateAllowedTopping(key.productId, key.toppingId, input);
  }

  @Delete('allowed-toppings/:id')
  @Authorize('ADMIN')
  deleteAllowedTopping(@Param('id') id: string) {
    const key = parseAllowedToppingId(id);
    return this.service.deleteAllowedTopping(key.productId, key.toppingId);
  }

  @Get('semi-products')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  findSemiProducts() {
    return this.service.findSemiProducts();
  }

  @Get('semi-products/:id')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  getSemiProduct(@Param('id', ParseIntPipe) id: number) {
    return this.service.getSemiProductById(id);
  }

  @Post('semi-products')
  @Authorize('ADMIN')
  createSemiProduct(@Body() input: CreateSemiProductDto) {
    return this.service.createSemiProduct(input);
  }

  @Patch('semi-products/:id')
  @Authorize('ADMIN')
  updateSemiProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSemiProductDto,
  ) {
    return this.service.updateSemiProduct(id, input);
  }

  @Delete('semi-products/:id')
  @Authorize('ADMIN')
  deleteSemiProduct(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteSemiProduct(id);
  }

  @Get('recipes')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  findRecipes() {
    return this.service.findRecipes();
  }

  @Get('recipes/:id')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  getRecipe(@Param('id', ParseIntPipe) id: number) {
    return this.service.getRecipeById(id);
  }

  @Post('recipes')
  @Authorize('ADMIN')
  createRecipe(@Body() input: CreateRecipeDto) {
    return this.service.createRecipe(input);
  }

  @Patch('recipes/:id')
  @Authorize('ADMIN')
  updateRecipe(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateRecipeDto,
  ) {
    return this.service.updateRecipe(id, input);
  }

  @Delete('recipes/:id')
  @Authorize('ADMIN')
  deleteRecipe(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteRecipe(id);
  }

  @Get('recipe-details')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  findRecipeDetails() {
    return this.service.findRecipeDetails();
  }

  @Get('recipe-details/:id')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  getRecipeDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.getRecipeDetailById(id);
  }

  @Post('recipe-details')
  @Authorize('ADMIN')
  createRecipeDetail(@Body() input: CreateRecipeDetailDto) {
    return this.service.createRecipeDetail(input);
  }

  @Patch('recipe-details/:id')
  @Authorize('ADMIN')
  updateRecipeDetail(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateRecipeDetailDto,
  ) {
    return this.service.updateRecipeDetail(id, input);
  }

  @Delete('recipe-details/:id')
  @Authorize('ADMIN')
  deleteRecipeDetail(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteRecipeDetail(id);
  }

  @Get('sizes')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  findProductSizes() {
    return this.service.findProductSizes();
  }

  @Get('sizes/:id')
  @Authorize('ADMIN', 'CASHIER', 'BARISTA')
  getProductSize(@Param('id', ParseIntPipe) id: number) {
    return this.service.getProductSizeById(id);
  }

  @Post('sizes')
  @Authorize('ADMIN')
  createProductSize(@Body() input: CreateProductSizeDto) {
    return this.service.createProductSize(input);
  }

  @Patch('sizes/:id')
  @Authorize('ADMIN')
  updateProductSize(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateProductSizeDto,
  ) {
    return this.service.updateProductSize(id, input);
  }

  @Delete('sizes/:id')
  @Authorize('ADMIN')
  deleteProductSize(@Param('id', ParseIntPipe) id: number) {
    return this.service.deleteProductSize(id);
  }
}
