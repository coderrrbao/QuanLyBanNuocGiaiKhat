import { ProductRepository } from './product.repository.js';
import { generateCode } from '../../common/utils/generateCode.js';
import { AppError } from '../../common/error/AppError.js';
import db from '../../config/database.js';

export class ProductService {
  #productRepository;

  #syncRelations = async (productId, productData, client) => {
    if (productData.sizes !== undefined) {
      if (productData.replaceSizes) {
        await client.query('DELETE FROM product_size WHERE product_id = $1', [productId]);
      }
      await this.#productRepository.createSizes(productId, productData.sizes, client);
    }

    if (productData.recipe) {
      const details = await this.#productRepository.resolveRecipeDetails(productData.recipe.details, client);
      await this.#productRepository.createOrUpdateRecipe(
        productId,
        generateCode('RECIPE'),
        { ...productData.recipe, details },
        client
      );
    }

    if (productData.allowedToppingCodes !== undefined) {
      const toppingIds = await this.#productRepository.findToppingIdsByCodes(productData.allowedToppingCodes, client);
      await this.#productRepository.syncAllowedToppings(productId, toppingIds, client);
    }

    if (productData.branchPrices !== undefined) {
      const branchPrices = await this.#productRepository.resolveBranchPrices(productData.branchPrices, client);
      await this.#productRepository.syncBranchPrices(productId, branchPrices, client);
    }
  };

  constructor(productRepository = new ProductRepository()) {
    this.#productRepository = productRepository;
  }

  create = async (productData) => {
    let categoryId = null;
    if (productData.categoryCode) {
      categoryId = await this.#productRepository.findCategoryIdByCode(productData.categoryCode);
      if (!categoryId) {
        throw new AppError(`Không tìm thấy danh mục '${productData.categoryCode}'.`, 404, 'categoryNotFound');
      }
    }

    const dataToSave = {
      ...productData,
      code: generateCode('PROD'),
      categoryId,
    };

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const product = await this.#productRepository.create(dataToSave, client);
      await this.#syncRelations(product.productId, dataToSave, client);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
    return this.#productRepository.findByCode(dataToSave.code);
  };

  getAll = async () => {
    return await this.#productRepository.findAll();
  };


  getByCodes = async (codes) => {

  }

  getByCode = async (productCode) => {
    const product = await this.#productRepository.findByCode(productCode);
    if (!product) {
      throw new AppError(`Không tìm thấy sản phẩm có mã '${productCode}'.`, 404, 'productNotFound');
    }
    return product;
  };

  update = async (productCode, updateData) => {
    let categoryId = null;
    const hasCategoryCode = Object.hasOwn(updateData, 'categoryCode');
    if (hasCategoryCode && updateData.categoryCode) {
      categoryId = await this.#productRepository.findCategoryIdByCode(updateData.categoryCode);
      if (!categoryId) {
        throw new AppError(`Không tìm thấy danh mục '${updateData.categoryCode}'.`, 404, 'categoryNotFound');
      }
    }

    const productData = {
      ...updateData,
      categoryId,
      hasCategoryId: hasCategoryCode,
      replaceSizes: updateData.sizes !== undefined,
    };

    const client = await db.getClient();
    try {
      await client.query('BEGIN');
      const updatedProduct = await this.#productRepository.update(productCode, productData, client);
      if (!updatedProduct) {
        throw new AppError(`Không tìm thấy sản phẩm có mã '${productCode}' để cập nhật.`, 404, 'productNotFound');
      }
      await this.#syncRelations(updatedProduct.productId, productData, client);
      await client.query('COMMIT');
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

    const updatedProduct = await this.#productRepository.findByCode(productCode);
    if (!updatedProduct) {
      throw new AppError(`Không tìm thấy sản phẩm có mã '${productCode}' để cập nhật.`, 404, 'productNotFound');
    }
    return updatedProduct;
  };

  deleteByCode = async (productCode) => {
    const isDeleted = await this.#productRepository.deleteByCode(productCode);
    if (!isDeleted) {
      throw new AppError(
        `Không tìm thấy sản phẩm có mã '${productCode}' hoặc sản phẩm đã bị xóa trước đó.`,
        404,
        'productNotFound'
      );
    }
    return { message: `Đã xóa sản phẩm '${productCode}' thành công.` };
  };
}