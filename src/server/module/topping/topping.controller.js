import { ToppingService } from './topping.service.js';

export class ToppingController {
  #toppingService;

  constructor(toppingService = new ToppingService()) {
    this.#toppingService = toppingService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#toppingService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo topping thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const toppings = await this.#toppingService.getAll();
      res.status(200).json({
        status: 'success',
        total: toppings.length,
        data: toppings.map(t => t.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  };

  getByCode = async (req, res, next) => {
    try {
      const item = await this.#toppingService.getByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        data: item.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const updated = await this.#toppingService.update(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật thông tin topping thành công',
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const result = await this.#toppingService.deleteByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}