import { RoleService } from './role.service.js';

export class RoleController {
  #roleService;

  constructor(roleService = new RoleService()) {
    this.#roleService = roleService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#roleService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo nhóm quyền mới thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const roles = await this.#roleService.getAll();
      res.status(200).json({
        status: 'success',
        total: roles.length,
        data: roles.map(role => role.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  };

  getByCode = async (req, res, next) => {
    try {
      const role = await this.#roleService.getByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        data: role.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const updatedRole = await this.#roleService.update(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật nhóm quyền thành công',
        data: updatedRole.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const result = await this.#roleService.deleteByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}