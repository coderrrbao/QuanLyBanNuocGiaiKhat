import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { generateCode } from '../../common/utils/generateCode.js';
import { EmployeeRepository } from './employee.repository.js';
import { AppError } from '../../common/error/AppError.js';
import env from '../../config/environment.js';

export class EmployeeService {
  #employeeRepository;
  #saltRounds = 10;

  constructor(employeeRepository = new EmployeeRepository()) {
    this.#employeeRepository = employeeRepository;
  }

  create = async (employee) => {
    const hashedPin = await bcrypt.hash(employee.pinCode, this.#saltRounds);

    const dataToSave = {
      ...employee,
      gender: employee.gender || null,
      dob: employee.dob || null,
      branchId: employee.branchId || null,
      imageUrl: employee.imageUrl || null,
      pinCode: hashedPin,
    };

    dataToSave.code = generateCode('EMP');
    try {
      return await this.#employeeRepository.create(dataToSave);
    } catch (error) {
      if (error.code === '23505' && error.detail?.includes('phoneNumber')) {
        throw new AppError(
          `Số điện thoại '${employee.phoneNumber}' đã được đăng ký cho nhân viên khác.`,
          409,
          'phoneNumberAlreadyExists'
        );
      }
      throw error;
    }
  };

  getAll = async () => {
    return await this.#employeeRepository.findAll();
  };

  getByCode = async (code) => {
    const employee = await this.#employeeRepository.getByCode(code);
    if (!employee) {
      throw new AppError(`Không tìm thấy nhân viên có mã '${code}'.`, 404, 'employeeNotFound');
    }
    return employee;
  };

  update = async (code, employee) => {
    const updatedEmployee = await this.#employeeRepository.update(code, employee);
    if (!updatedEmployee) {
      throw new AppError(`Không tìm thấy nhân viên có mã '${code}' để cập nhật.`, 404, 'employeeNotFound');
    }

    return updatedEmployee;
  };

  changePin = async (code, { oldPin, newPin }) => {
    const employee = await this.#employeeRepository.getByCode(code);
    if (!employee) {
      throw new AppError(`Không tìm thấy nhân viên có mã '${code}'.`, 404, 'employeeNotFound');
    }

    const employeeWithPin = await this.#employeeRepository.findByPhoneWithPin(employee.phoneNumber);
    const isMatched = await bcrypt.compare(oldPin, employeeWithPin.pinCode);
    if (!isMatched) {
      throw new AppError('Mã PIN cũ không chính xác.', 400, 'invalidOldPin');
    }

    const hashedNewPin = await bcrypt.hash(newPin, this.#saltRounds);
    await this.#employeeRepository.updatePin(code, hashedNewPin);

    return { message: 'Đổi mã PIN thành công.' };
  };

  deleteByCode = async (code) => {
    const employee = await this.getByCode(code);
    if (employee.isAdmin()) {
      throw new AppError('Không thể xóa tài khoản Quản trị tối cao (ADMIN).', 403, 'forbiddenDeleteAdmin');
    }

    const isDeleted = await this.#employeeRepository.deleteByCode(code);
    if (!isDeleted) {
      throw new AppError(`Không tìm thấy nhân viên có mã '${code}' hoặc đã bị xóa trước đó.`, 404, 'employeeNotFound');
    }

    return { message: `Đã xóa nhân viên '${code}' thành công.` };
  };

  loginPos = async ({ phoneNumber, pinCode }) => {
    const employee = await this.#employeeRepository.findByPhoneWithPin(phoneNumber);
    if (!employee) {
      throw new AppError('Số điện thoại hoặc mã PIN không chính xác.', 401, 'invalidCredentials');
    }

    const isPinValid = await bcrypt.compare(pinCode, employee.pinCode);
    if (!isPinValid) {
      throw new AppError('Số điện thoại hoặc mã PIN không chính xác.', 401, 'invalidCredentials');
    }

    if (employee.role?.allowedPlatform !== 'POS' && !employee.isAdmin()) {
      throw new AppError('Tài khoản này không có quyền truy cập vào hệ thống POS.', 403, 'posAccessDenied');
    }

    if (!env.jwtSecret) {
      throw new AppError('Chưa cấu hình JWT_SECRET.', 503, 'authenticationUnavailable');
    }

    const token = jwt.sign({
      employeeId: employee.id,
      employeeCode: employee.code,
      fullName: employee.fullName,
      branchId: employee.branch?.id ?? null,
      roleCode: employee.role?.code,
    }, env.jwtSecret, { expiresIn: '8h' });

    return {
      message: 'Đăng nhập thành công',
      token,
      employee: employee.toJSON(),
    };
  };
}