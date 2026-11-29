import {
  BadRequestException,
  Body,
  UploadedFile,
  UseInterceptors,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Express } from 'express';
import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { Authorize } from '../../common/decorators/authorize.decorator.js';
import { CodeParamsDto } from '../../common/dto/code-params.dto.js';
import { Product } from './product.js';
import { SemiProduct } from './semi-product.js';
import { Recipe } from './recipe.js';
import { RecipeDetail } from './recipe-detail.js';
import { ProductSize } from './product-size.js';
import { ProductAllowedTopping } from './product-allowed-topping.js';
import {
  CreateProductRequest,
  UpdateProductRequest,
  CreateSemiProductRequest,
  UpdateSemiProductRequest,
  CreateRecipeRequest,
  UpdateRecipeRequest,
  CreateRecipeDetailRequest,
  UpdateRecipeDetailRequest,
  CreateProductSizeRequest,
  UpdateProductSizeRequest,
  ProductAllowedToppingRequest,
} from './product.validator.js';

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

@Controller('product')
@Authorize('ADMIN')
export class ProductsController {
  constructor(
    private readonly product: Product,
    private readonly semiProduct: SemiProduct,
    private readonly recipe: Recipe,
    private readonly recipeDetail: RecipeDetail,
    private readonly productSize: ProductSize,
    private readonly productAllowedTopping: ProductAllowedTopping,
  ) {}

  @Post('upload-image')
  @UseInterceptors(FileInterceptor('image', {
    storage: multer.diskStorage({
      destination: (_request, _file, callback) => {
        const directory = path.resolve(process.cwd(), 'access', 'img');
        fs.mkdirSync(directory, { recursive: true });
        callback(null, directory);
      },
      filename: (_request, file, callback) => {
        const extension = path.extname(file.originalname).toLowerCase();
        callback(null, `${randomUUID()}${extension}`);
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_request, file, callback) => {
      callback(null, /^image\/(jpeg|png|gif|webp|avif|svg\+xml)$/.test(file.mimetype));
    },
  }))
  uploadImage(@UploadedFile() file: Express.Multer.File | undefined) {
    if (!file) {
      throw new BadRequestException('Vui lòng tải lên một tệp ảnh hợp lệ (tối đa 10 MB).');
    }
    return {
      imageUrl: `http://localhost:3000/access/img/${encodeURIComponent(file.filename)}`,
    };
  }

@Get()
  @Authorize('ADMIN', 'STAFF')
  findAll() {
  return this.product.findAll();
  }

@Get('id/:id')
  getById(@Param('id', ParseIntPipe) id: number) {
  return this.product.getById(id);
  }

@Get(':code')
findByCode(@Param() params: CodeParamsDto) {
  return this.product.findOne(params.code);
  }

@Post()
  @Authorize('ADMIN')
create(@Body() body: CreateProductRequest) {
  return this.product.create(body);
  }

@Put(':code')
  @Authorize('ADMIN')
update(
  @Param() params: CodeParamsDto,
  @Body() body: UpdateProductRequest,
) {
  return this.product.update(params.code, body);
  }

@Delete(':code')
  @Authorize('ADMIN')
delete(@Param() params: CodeParamsDto) {
  return this.product.delete(params.code);
  }

@Get('resources/allowed-toppings')
  @Authorize('ADMIN', 'STAFF')
  findAllowedToppings() {
    return this.productAllowedTopping.findAllowedToppings();
  }

@Get('resources/allowed-toppings/:id')
  @Authorize('ADMIN', 'STAFF')
  getAllowedTopping(@Param('id') id: string) {
    const key = parseAllowedToppingId(id);
    return this.productAllowedTopping.getAllowedTopping(key.productId, key.toppingId);
  }

@Post('resources/allowed-toppings')
  @Authorize('ADMIN')
  createAllowedTopping(@Body() input: ProductAllowedToppingRequest) {
    return this.productAllowedTopping.createAllowedTopping(input);
  }

@Patch('resources/allowed-toppings/:id')
  @Authorize('ADMIN')
  updateAllowedTopping(
    @Param('id') id: string,
    @Body() input: ProductAllowedToppingRequest,
  ) {
    const key = parseAllowedToppingId(id);
    return this.productAllowedTopping.updateAllowedTopping(key.productId, key.toppingId, input);
  }

@Delete('resources/allowed-toppings/:id')
  @Authorize('ADMIN')
  deleteAllowedTopping(@Param('id') id: string) {
    const key = parseAllowedToppingId(id);
    return this.productAllowedTopping.deleteAllowedTopping(key.productId, key.toppingId);
  }

@Get('resources/semi-products')
  @Authorize('ADMIN', 'STAFF')
  findSemiProducts() {
    return this.semiProduct.findSemiProducts();
  }

@Get('resources/semi-products/:id')
  @Authorize('ADMIN', 'STAFF')
  getSemiProduct(@Param('id', ParseIntPipe) id: number) {
    return this.semiProduct.getSemiProductById(id);
  }

@Post('resources/semi-products')
  @Authorize('ADMIN')
  createSemiProduct(@Body() input: CreateSemiProductRequest) {
    return this.semiProduct.createSemiProduct(input);
  }

@Patch('resources/semi-products/:id')
  @Authorize('ADMIN')
  updateSemiProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateSemiProductRequest,
  ) {
    return this.semiProduct.updateSemiProduct(id, input);
  }

@Delete('resources/semi-products/:id')
  @Authorize('ADMIN')
  deleteSemiProduct(@Param('id', ParseIntPipe) id: number) {
    return this.semiProduct.deleteSemiProduct(id);
  }

@Get('resources/recipes')
  @Authorize('ADMIN', 'STAFF')
  findRecipes() {
    return this.recipe.findRecipes();
  }

@Get('resources/recipes/:id')
  @Authorize('ADMIN', 'STAFF')
  getRecipe(@Param('id', ParseIntPipe) id: number) {
    return this.recipe.getRecipeById(id);
  }

@Post('resources/recipes')
  @Authorize('ADMIN')
  createRecipe(@Body() input: CreateRecipeRequest) {
    return this.recipe.createRecipe(input);
  }

@Patch('resources/recipes/:id')
  @Authorize('ADMIN')
  updateRecipe(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateRecipeRequest,
  ) {
    return this.recipe.updateRecipe(id, input);
  }

@Delete('resources/recipes/:id')
  @Authorize('ADMIN')
  deleteRecipe(@Param('id', ParseIntPipe) id: number) {
    return this.recipe.deleteRecipe(id);
  }

@Get('resources/recipe-details')
  @Authorize('ADMIN', 'STAFF')
  findRecipeDetails() {
    return this.recipeDetail.findRecipeDetails();
  }

@Get('resources/recipe-details/:id')
  @Authorize('ADMIN', 'STAFF')
  getRecipeDetail(@Param('id', ParseIntPipe) id: number) {
    return this.recipeDetail.getRecipeDetailById(id);
  }

@Post('resources/recipe-details')
  @Authorize('ADMIN')
  createRecipeDetail(@Body() input: CreateRecipeDetailRequest) {
    return this.recipeDetail.createRecipeDetail(input);
  }

@Patch('resources/recipe-details/:id')
  @Authorize('ADMIN')
  updateRecipeDetail(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateRecipeDetailRequest,
  ) {
    return this.recipeDetail.updateRecipeDetail(id, input);
  }

@Delete('resources/recipe-details/:id')
  @Authorize('ADMIN')
  deleteRecipeDetail(@Param('id', ParseIntPipe) id: number) {
    return this.recipeDetail.deleteRecipeDetail(id);
  }

@Get('resources/sizes')
  @Authorize('ADMIN', 'STAFF')
  findProductSizes() {
    return this.productSize.findProductSizes();
  }

@Get('resources/sizes/:id')
  @Authorize('ADMIN', 'STAFF')
  getProductSize(@Param('id', ParseIntPipe) id: number) {
    return this.productSize.getProductSizeById(id);
  }

@Post('resources/sizes')
  @Authorize('ADMIN')
  createProductSize(@Body() input: CreateProductSizeRequest) {
    return this.productSize.createProductSize(input);
  }

@Patch('resources/sizes/:id')
  @Authorize('ADMIN')
  updateProductSize(
    @Param('id', ParseIntPipe) id: number,
    @Body() input: UpdateProductSizeRequest,
  ) {
    return this.productSize.updateProductSize(id, input);
  }

@Delete('resources/sizes/:id')
  @Authorize('ADMIN')
  deleteProductSize(@Param('id', ParseIntPipe) id: number) {
    return this.productSize.deleteProductSize(id);
  }
}
