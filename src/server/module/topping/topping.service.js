import { generateCode } from '../../common/utils/generateCode.js';
import { AppError } from '../../common/error/AppError.js';
import { ToppingRepository } from './topping.repository.js';

export class ToppingService {
    #toppingRepository;

    constructor(toppingRepository = new ToppingRepository()) {
        this.#toppingRepository = toppingRepository;
    }

    create = async (topping) => {
        const dataToSave = {
            ...topping,
            code: generateCode('TOP'),
            semiProductId: topping.semiProductId ?? null,
            ingredientId: topping.ingredientId ?? null,
            isActive: topping.isActive ?? true,
        };
        return await this.#toppingRepository.create(dataToSave);
    };

    getAll = async () => {
        return await this.#toppingRepository.findAll();
    };

    getByCode = async (code) => {
        const topping = await this.#toppingRepository.findByCode(code);
        if (!topping) {
            throw new AppError(`Không tìm thấy topping có mã '${code}'.`, 404, 'toppingNotFound');
        }
        return topping;
    };

    update = async (code, updateData) => {
        const existing = await this.#toppingRepository.findByCode(code);
        if (!existing) {
            throw new AppError(`Không tìm thấy topping có mã '${code}' để cập nhật.`, 404, 'toppingNotFound');
        }

        const itemType = updateData.itemType ?? existing.itemType;
        let semiProductId = updateData.semiProductId !== undefined
            ? updateData.semiProductId
            : existing.semiProductId;
        let ingredientId = updateData.ingredientId !== undefined
            ? updateData.ingredientId
            : existing.ingredientId;

        if (itemType !== existing.itemType) {
            if (itemType === 'semiProduct' && semiProductId != null) ingredientId = null;
            if (itemType === 'INGREDIENT' && ingredientId != null) semiProductId = null;
        }

        const hasValidSource = itemType === 'semiProduct'
            ? semiProductId != null && ingredientId == null
            : itemType === 'INGREDIENT' && ingredientId != null && semiProductId == null;
        if (!hasValidSource) {
            throw new AppError(
                'Topping phải chọn đúng một nguồn trừ kho phù hợp với loại topping.',
                400,
                'invalidToppingSource'
            );
        }

        const dataToSave = {
            name: updateData.name ?? existing.name,
            price: updateData.price ?? existing.price,
            itemType,
            semiProductId,
            ingredientId,
            standardQuantity: updateData.standardQuantity ?? existing.standardQuantity,
            isActive: updateData.isActive ?? existing.isActive,
        };
        const updated = await this.#toppingRepository.update(code, dataToSave);
        if (!updated) {
            throw new AppError(`Không tìm thấy topping có mã '${code}' để cập nhật.`, 404, 'toppingNotFound');
        }
        return updated;
    };

    deleteByCode = async (code) => {
        const isDeleted = await this.#toppingRepository.deleteByCode(code);
        if (!isDeleted) {
            throw new AppError(`Không tìm thấy topping có mã '${code}' hoặc đã bị xóa trước đó.`, 404, 'toppingNotFound');
        }
        return { message: `Đã xóa topping '${code}' thành công.` };
    };
}
