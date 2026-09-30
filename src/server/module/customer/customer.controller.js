import { CustomerService } from './customer.service.js';

export class CustomerController {
  #customerService;

  constructor(customerService = new CustomerService()) {
    this.#customerService = customerService;
  }

  create = async (req, res, next) => {
    try {
      const result = await this.#customerService.create(req.body);
      res.status(201).json({
        status: 'success',
        message: 'Tạo thông tin khách hàng thành công',
        data: result.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getAll = async (req, res, next) => {
    try {
      const customers = await this.#customerService.getAll();
      res.status(200).json({
        status: 'success',
        total: customers.length,
        data: customers.map(c => c.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  };

  getByPhone = async (req, res, next) => {
    try {
      const customer = await this.#customerService.getByPhone(req.params.phone);
      res.status(200).json({
        status: 'success',
        data: customer.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  getOrCreateByPhone = async (req, res, next) => {
    try {
      const customer = await this.#customerService.getOrCreateByPhone(req.body.phoneNumber);
      res.status(200).json({
        status: 'success',
        message: 'Lấy thông tin khách hàng thành công',
        data: customer.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  updateByPhone = async (req, res, next) => {
    try {
      const updated = await this.#customerService.updateByPhone(req.params.phone, req.body);
      res.status(200).json({
        status: 'success',
        message: 'Cập nhật thông tin khách hàng thành công',
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  };

  deleteByPhone = async (req, res, next) => {
    try {
      const result = await this.#customerService.deleteByPhone(req.params.phone);
      res.status(200).json({
        status: 'success',
        message: result.message,
      });
    } catch (error) {
      next(error);
    }
  };
}