import { ProductService } from './product.service.js';

export class ProductController {
  #productService;

  constructor(productService = new ProductService()) {
    this.#productService = productService;
  }

  create = async (req, res, next) => {
    try {
      const productData = req.body;
      const createdProduct = await this.#productService.create(productData);

      return res.status(201).json({
        status: 'success',
        message: 'Tạo sản phẩm thành công',
        data: createdProduct,
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const products = await this.#productService.getAll();
      return res.status(200).json({
        status: 'success',
        total: products.length,
        data: products,
      });
    } catch (error) {
      next(error);
    }
  };

  getByCode = async (req, res, next) => {
    try {
      const { code: productCode } = req.params;
      const product = await this.#productService.getByCode(productCode);

      return res.status(200).json({
        status: 'success',
        data: product,
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const { code: productCode } = req.params;
      const updateData = req.body;

      const updatedProduct = await this.#productService.update(productCode, updateData);

      return res.status(200).json({
        status: 'success',
        message: 'Cập nhật sản phẩm thành công',
        data: updatedProduct,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const { code: productCode } = req.params;
      const result = await this.#productService.deleteByCode(productCode);

      return res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}