import { BranchService } from './branch.service.js';

export class BranchController {
  #branchService;

  constructor(branchService = new BranchService()) {
    this.#branchService = branchService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#branchService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo chi nhánh mới thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const list = await this.#branchService.getAll();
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
      const item = await this.#branchService.getByCode(req.params.code);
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
      const updated = await this.#branchService.update(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật thông tin chi nhánh thành công',
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const result = await this.#branchService.deleteByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}