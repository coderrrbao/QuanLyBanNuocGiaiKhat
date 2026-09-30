import { generateCode } from '../../common/utils/generateCode.js';
import { PromotionRepository } from './promotion.repository.js';
import { AppError } from '../../common/error/AppError.js';

export class PromotionService {
  #promotionRepository;

  constructor(promotionRepository = new PromotionRepository()) {
    this.#promotionRepository = promotionRepository;
  }

  create = async (promotion) => {
    const dataToSave = {
      ...promotion,
      voucherCode: promotion.voucherCode || null,
      categoryId: promotion.categoryId || null,
      productId: promotion.productId || null,
      branchId: promotion.branchId || null,
    };

    dataToSave.code = generateCode('PROMO');
    try {
      return await this.#promotionRepository.create(dataToSave);
    } catch (error) {
      if (error.code === '23505' && error.detail?.includes('voucherCode')) {
        throw new AppError(
          `Mã voucher '${promotion.voucherCode}' đã tồn tại trong hệ thống.`,
          409,
          'voucherAlreadyExists'
        );
      }
      throw error;
    }
  };

  getAll = async () => {
    return await this.#promotionRepository.findAll();
  };

  getByCode = async (code) => {
    const promotion = await this.#promotionRepository.findByCode(code);
    if (!promotion) {
      throw new AppError(`Không tìm thấy chương trình khuyến mãi có mã '${code}'.`, 404, 'promotionNotFound');
    }
    return promotion;
  };

  verifyVoucher = async (voucherCode) => {
    const promotion = await this.#promotionRepository.findByVoucherCode(voucherCode);
    if (!promotion) {
      throw new AppError(`Mã voucher '${voucherCode}' không tồn tại hoặc không hợp lệ.`, 404, 'voucherNotFound');
    }

    if (!promotion.isValidNow()) {
      throw new AppError(`Mã voucher '${voucherCode}' đã hết hạn sử dụng hoặc chưa tới đợt áp dụng.`, 400, 'voucherExpired');
    }

    return promotion;
  };

  update = async (code, promotion) => {
    try {
      const updated = await this.#promotionRepository.update(code, promotion);
      if (!updated) {
        throw new AppError(`Không tìm thấy chương trình khuyến mãi có mã '${code}' để cập nhật.`, 404, 'promotionNotFound');
      }
      return updated;
    } catch (error) {
      if (error.code === '23505' && error.detail?.includes('voucherCode')) {
        throw new AppError(
          `Mã voucher '${promotion.voucherCode}' đã tồn tại trong hệ thống.`,
          409,
          'voucherAlreadyExists'
        );
      }
      throw error;
    }
  };

  deleteByCode = async (code) => {
    const isDeleted = await this.#promotionRepository.deleteByCode(code);
    if (!isDeleted) {
      throw new AppError(`Không tìm thấy chương trình khuyến mãi có mã '${code}' hoặc đã bị xóa trước đó.`, 404, 'promotionNotFound');
    }

    return { message: `Đã xóa chương trình khuyến mãi '${code}' thành công.` };
  };
}