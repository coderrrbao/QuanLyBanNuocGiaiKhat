import { Injectable } from '@nestjs/common';
import {
  CatalogRepository,
  type IngredientInput,
  type SupplierInput,
  type SupplierItemInput,
} from './catalog.repository.js';

@Injectable()
export class CatalogService {
  constructor(private readonly repository: CatalogRepository) {}

  findCategories() {
    return this.repository.findCategories();
  }

  findIngredients() {
    return this.repository.findIngredients();
  }

  getIngredientById(id: number) {
    return this.repository.getIngredientById(id);
  }

  createIngredient(input: IngredientInput) {
    return this.repository.createIngredient(input);
  }

  updateIngredient(id: number, input: IngredientInput) {
    return this.repository.updateIngredient(id, input);
  }

  deleteIngredient(id: number) {
    return this.repository.deleteIngredient(id);
  }

  findSuppliers() {
    return this.repository.findSuppliers();
  }

  getSupplierById(id: number) {
    return this.repository.getSupplierById(id);
  }

  createSupplier(input: SupplierInput) {
    return this.repository.createSupplier(input);
  }

  updateSupplier(id: number, input: SupplierInput) {
    return this.repository.updateSupplier(id, input);
  }

  deleteSupplier(id: number) {
    return this.repository.deleteSupplier(id);
  }

  findSupplierItems() {
    return this.repository.findSupplierItems();
  }

  getSupplierItemById(id: number) {
    return this.repository.getSupplierItemById(id);
  }

  createSupplierItem(input: SupplierItemInput) {
    return this.repository.createSupplierItem(input);
  }

  updateSupplierItem(id: number, input: SupplierItemInput) {
    return this.repository.updateSupplierItem(id, input);
  }

  deleteSupplierItem(id: number) {
    return this.repository.deleteSupplierItem(id);
  }
}
