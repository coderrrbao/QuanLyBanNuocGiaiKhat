import { PromotionService } from './promotion.service.js';

export class PromotionController {
  #promotionService;

  constructor(promotionService = new PromotionService()) {
    this.#promotionService = promotionService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#promotionService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo chương trình khuyến mãi thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const list = await this.#promotionService.getAll();
      res.status(200).json({
        status: 'success',
        total: list.length,
        data: list.map(item => item.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  };

  getByCode = async (req, res, next) => {
    try {
      const item = await this.#promotionService.getByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        data: item.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  verifyVoucher = async (req, res, next) => {
    try {
      const item = await this.#promotionService.verifyVoucher(req.params.voucherCode);
      res.status(200).json({
        status: 'success',
        message: 'Mã voucher hợp lệ',
        data: item.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const updated = await this.#promotionService.update(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật chương trình khuyến mãi thành công',
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const result = await this.#promotionService.deleteByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}