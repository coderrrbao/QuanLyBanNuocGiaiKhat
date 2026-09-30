import { MembershipTierService } from './membershipTier.service.js';

export class MembershipTierController {
  #membershipTierService;

  constructor(membershipTierService = new MembershipTierService()) {
    this.#membershipTierService = membershipTierService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#membershipTierService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo hạng thành viên thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const list = await this.#membershipTierService.getAll();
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
      const item = await this.#membershipTierService.getByCode(req.params.code);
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
      const updated = await this.#membershipTierService.update(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật hạng thành viên thành công',
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const result = await this.#membershipTierService.deleteByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}