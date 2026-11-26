import { Injectable } from '@nestjs/common';
import type {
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
import { ProductResourcesRepository } from './product-resources.repository.js';

@Injectable()
export class ProductResourcesService {
  constructor(private readonly repository: ProductResourcesRepository) {}

  findSemiProducts() { return this.repository.findSemiProducts(); }
  getSemiProductById(id: number) { return this.repository.getSemiProductById(id); }
  createSemiProduct(input: CreateSemiProductDto) { return this.repository.createSemiProduct(input); }
  updateSemiProduct(id: number, input: UpdateSemiProductDto) {
    return this.repository.updateSemiProduct(id, input);
  }
  deleteSemiProduct(id: number) { return this.repository.deleteSemiProduct(id); }

  findRecipes() { return this.repository.findRecipes(); }
  getRecipeById(id: number) { return this.repository.getRecipeById(id); }
  createRecipe(input: CreateRecipeDto) { return this.repository.createRecipe(input); }
  updateRecipe(id: number, input: UpdateRecipeDto) {
    return this.repository.updateRecipe(id, input);
  }
  deleteRecipe(id: number) { return this.repository.deleteRecipe(id); }

  findRecipeDetails() { return this.repository.findRecipeDetails(); }
  getRecipeDetailById(id: number) { return this.repository.getRecipeDetailById(id); }
  createRecipeDetail(input: CreateRecipeDetailDto) {
    return this.repository.createRecipeDetail(input);
  }
  updateRecipeDetail(id: number, input: UpdateRecipeDetailDto) {
    return this.repository.updateRecipeDetail(id, input);
  }
  deleteRecipeDetail(id: number) { return this.repository.deleteRecipeDetail(id); }

  findProductSizes() { return this.repository.findProductSizes(); }
  getProductSizeById(id: number) { return this.repository.getProductSizeById(id); }
  createProductSize(input: CreateProductSizeDto) {
    return this.repository.createProductSize(input);
  }
  updateProductSize(id: number, input: UpdateProductSizeDto) {
    return this.repository.updateProductSize(id, input);
  }
  deleteProductSize(id: number) { return this.repository.deleteProductSize(id); }

  findAllowedToppings() { return this.repository.findAllowedToppings(); }
  getAllowedTopping(productId: number, toppingId: number) {
    return this.repository.getAllowedTopping(productId, toppingId);
  }
  createAllowedTopping(input: CreateAllowedToppingDto) {
    return this.repository.createAllowedTopping(input);
  }
  updateAllowedTopping(
    productId: number,
    toppingId: number,
    input: CreateAllowedToppingDto,
  ) {
    return this.repository.updateAllowedTopping(productId, toppingId, input);
  }
  deleteAllowedTopping(productId: number, toppingId: number) {
    return this.repository.deleteAllowedTopping(productId, toppingId);
  }
}
