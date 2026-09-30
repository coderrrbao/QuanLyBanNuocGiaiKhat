import { EmployeeService } from './employee.service.js';

export class EmployeeController {
  #employeeService;

  constructor(employeeService = new EmployeeService()) {
    this.#employeeService = employeeService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#employeeService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo tài khoản nhân viên thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const employees = await this.#employeeService.getAll();
      res.status(200).json({
        status: 'success',
        total: employees.length,
        data: employees.map(emp => emp.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  };

  getByCode = async (req, res, next) => {
    try {
      const employee = await this.#employeeService.getByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        data: employee.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const updated = await this.#employeeService.update(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật thông tin nhân viên thành công',
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  changePin = async (req, res, next) => {
    try {
      const result = await this.#employeeService.changePin(req.params.code, req.body);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByCode = async (req, res, next) => {
    try {
      const result = await this.#employeeService.deleteByCode(req.params.code);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };

  loginPos = async (req, res, next) => {
    try {
      const result = await this.#employeeService.loginPos(req.body);
      res.status(200).json({
        status: 'success',
        message: result.message,
        token: result.token,
        data: result.employee,
      });
    } catch (error) {
      next(error);
    }
  };
}