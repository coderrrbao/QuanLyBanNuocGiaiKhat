import { generateCode } from '../../common/utils/generateCode.js';
import { CustomerRepository } from './customer.repository.js';
import { AppError } from '../../common/error/AppError.js';

export class CustomerService {
  #customerRepository;

  constructor(customerRepository = new CustomerRepository()) {
    this.#customerRepository = customerRepository;
  }

  create = async (customer) => {
    const dataToSave = {
      ...customer,
      fullName: customer.fullName || null,
      gender: customer.gender || null,
      tierId: customer.tierId || null,
    };

    dataToSave.code = generateCode('CUST');
    try {
      return await this.#customerRepository.create(dataToSave);
    } catch (error) {
      if (error.code === '23505' && error.detail?.includes('phoneNumber')) {
        throw new AppError(
          `Khách hàng với số điện thoại '${customer.phoneNumber}' đã tồn tại trong hệ thống.`,
          409,
          'customerAlreadyExists'
        );
      }
      throw error;
    }
  };

  getAll = async () => {
    return await this.#customerRepository.findAll();
  };

  getByPhone = async (phone) => {
    const customer = await this.#customerRepository.findByPhone(phone);
    if (!customer) {
      throw new AppError(`Không tìm thấy khách hàng có số điện thoại '${phone}'.`, 404, 'customerNotFound');
    }
    return customer;
  };

  // Tra cứu hoặc tự động tạo mới tại quầy POS khi khách đọc SĐT tích điểm
  getOrCreateByPhone = async (phoneNumber) => {
    const existing = await this.#customerRepository.findByPhone(phoneNumber);
    if (existing) return existing;

    return await this.create({ phoneNumber });
  };

  updateByPhone = async (phone, customer) => {
    const updated = await this.#customerRepository.updateByPhone(phone, customer);
    if (!updated) {
      throw new AppError(`Không tìm thấy khách hàng có số điện thoại '${phone}' để cập nhật.`, 404, 'customerNotFound');
    }

    return updated;
  };

  deleteByPhone = async (phone) => {
    const isDeleted = await this.#customerRepository.deleteByPhone(phone);
    if (!isDeleted) {
      throw new AppError(`Không tìm thấy khách hàng có số điện thoại '${phone}' hoặc đã bị xóa trước đó.`, 404, 'customerNotFound');
    }

    return { message: `Đã xóa khách hàng có số điện thoại '${phone}' thành công.` };
  };
}