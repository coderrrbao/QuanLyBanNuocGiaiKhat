import { generateCode } from '../../common/utils/generateCode.js';
import { BranchRepository } from './branch.repository.js';
import { AppError } from '../../common/error/AppError.js';

export class BranchService {
  #branchRepository;

  constructor(branchRepository = new BranchRepository()) {
    this.#branchRepository = branchRepository;
  }

  create = async (branch) => {
    const dataToSave = {
      ...branch,
      phoneNumber: branch.phoneNumber || null,
      taxCode: branch.taxCode || null,
      legalEntityName: branch.legalEntityName || null,
    };

    dataToSave.code = generateCode('BR');
    return await this.#branchRepository.create(dataToSave);
  };

  getAll = async () => {
    return await this.#branchRepository.findAll();
  };

  getByCode = async (code) => {
    const branch = await this.#branchRepository.findByCode(code);
    if (!branch) {
      throw new AppError(`Không tìm thấy chi nhánh có mã '${code}'.`, 404, 'branchNotFound');
    }
    return branch;
  };

  update = async (code, branch) => {
    const updated = await this.#branchRepository.update(code, branch);
    if (!updated) {
      throw new AppError(`Không tìm thấy chi nhánh có mã '${code}' để cập nhật.`, 404, 'branchNotFound');
    }

    return updated;
  };

  deleteByCode = async (code) => {
    const branch = await this.getByCode(code);
    if (branch.isCentralHub) {
      throw new AppError('Không thể xóa Chi nhánh tổng (Central Hub) của chuỗi.', 403, 'forbiddenDeleteCentralHub');
    }

    const isDeleted = await this.#branchRepository.deleteByCode(code);
    if (!isDeleted) {
      throw new AppError(`Không tìm thấy chi nhánh có mã '${code}' hoặc đã bị xóa trước đó.`, 404, 'branchNotFound');
    }

    return { message: `Đã xóa chi nhánh '${code}' thành công.` };
  };
}