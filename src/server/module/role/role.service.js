import { RoleRepository } from './role.repository.js';
import { Role } from './role.entity.js';
import { AppError } from '../../common/error/AppError.js';

export class RoleService {
  #roleRepository;

  constructor(roleRepository = new RoleRepository()) {
    this.#roleRepository = roleRepository;
  }

  create = async (role) => {
    try {
      return await this.#roleRepository.create(role);
    } catch (error) {
      if (error.code === '23505') {
        throw new AppError(
          `Nhóm quyền có mã '${role.code}' đã tồn tại trong hệ thống.`,
          409,
          'roleAlreadyExists'
        );
      }
      throw error;
    }
  };

  getAll = async () => {
    return await this.#roleRepository.findAll();
  };

  getByCode = async (code) => {
    const role = await this.#roleRepository.findByCode(code);
    if (!role) {
      throw new AppError(
        `Không tìm thấy nhóm quyền có mã '${code}'.`,
        404,
        'roleNotFound'
      );
    }
    return role;
  };

  update = async (code, role) => {
    const updatedRole = await this.#roleRepository.update(code, role);
    if (!updatedRole) {
      throw new AppError(
        `Không tìm thấy nhóm quyền có mã '${code}' để cập nhật.`,
        404,
        'roleNotFound'
      );
    }

    return updatedRole;
  };

  deleteByCode = async (code) => {
    if (code === Role.CODES.ADMIN) {
      throw new AppError(
        'Không thể xóa nhóm quyền Quản trị tối cao (ADMIN) của hệ thống.',
        403,
        'forbiddenDeleteSystemRole'
      );
    }

    const isDeleted = await this.#roleRepository.deleteByCode(code);
    if (!isDeleted) {
      throw new AppError(
        `Không tìm thấy nhóm quyền có mã '${code}' hoặc nhóm quyền đã bị xóa trước đó.`,
        404,
        'roleNotFound'
      );
    }

    return { message: `Đã xóa nhóm quyền '${code}' thành công.` };
  };
}