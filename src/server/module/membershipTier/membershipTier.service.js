import { generateCode } from '../../common/utils/generateCode.js';
import { MembershipTierRepository } from './membershipTier.repository.js';
import { AppError } from '../../common/error/AppError.js';

export class MembershipTierService {
  #membershipTierRepository;

  constructor(membershipTierRepository = new MembershipTierRepository()) {
    this.#membershipTierRepository = membershipTierRepository;
  }

  create = async (membershipTier) => {
    const dataToSave = { ...membershipTier };

    dataToSave.code = generateCode('TIER');
    return await this.#membershipTierRepository.create(dataToSave);
  };

  getAll = async () => {
    return await this.#membershipTierRepository.findAll();
  };

  getByCode = async (code) => {
    const tier = await this.#membershipTierRepository.findByCode(code);
    if (!tier) {
      throw new AppError(`Không tìm thấy hạng thành viên có mã '${code}'.`, 404, 'membershipTierNotFound');
    }
    return tier;
  };

  update = async (code, membershipTier) => {
    const updated = await this.#membershipTierRepository.update(code, membershipTier);
    if (!updated) {
      throw new AppError(`Không tìm thấy hạng thành viên có mã '${code}' để cập nhật.`, 404, 'membershipTierNotFound');
    }

    return updated;
  };

  deleteByCode = async (code) => {
    const isDeleted = await this.#membershipTierRepository.deleteByCode(code);
    if (!isDeleted) {
      throw new AppError(`Không tìm thấy hạng thành viên có mã '${code}' hoặc đã bị xóa trước đó.`, 404, 'membershipTierNotFound');
    }

    return { message: `Đã xóa hạng thành viên '${code}' thành công.` };
  };
}