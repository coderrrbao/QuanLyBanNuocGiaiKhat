import { z } from 'zod';
import { Promotion } from './promotion.entity.js';

const validTypes = Object.values(Promotion.TYPES);

export const createPromotionSchema = z
  .object({
    name: z
      .string({ requiredError: 'Tên chương trình khuyến mãi không được để trống' })
      .trim()
      .min(2, 'Tên khuyến mãi phải có ít nhất 2 ký tự')
      .max(255, 'Tên khuyến mãi không được vượt quá 255 ký tự'),

    type: z
      .enum(validTypes, {
        errorMap: () => ({ message: `Loại khuyến mãi phải là: ${validTypes.join(', ')}` }),
      })
      .default(Promotion.TYPES.AUTO),

    voucherCode: z
      .string()
      .trim()
      .max(50, 'Mã voucher không được vượt quá 50 ký tự')
      .transform(val => val.toUpperCase())
      .nullish(),

    categoryId: z.number().int().positive('Mã danh mục không hợp lệ').nullish(),
    productId: z.number().int().positive('Mã sản phẩm không hợp lệ').nullish(),
    branchId: z.number().int().positive('Mã chi nhánh không hợp lệ').nullish(),

    discountPercentage: z
      .number({ requiredError: 'Phần trăm giảm giá không được để trống' })
      .int('Phần trăm giảm giá phải là số nguyên')
      .min(0, 'Phần trăm giảm giá tối thiểu là 0%')
      .max(100, 'Phần trăm giảm giá tối đa là 100%'),

    startDate: z
      .string({ requiredError: 'Ngày bắt đầu là bắt buộc' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày bắt đầu phải đúng định dạng YYYY-MM-DD'),

    endDate: z
      .string({ requiredError: 'Ngày kết thúc là bắt buộc' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày kết thúc phải đúng định dạng YYYY-MM-DD'),
  })
  .refine(data => new Date(data.startDate) <= new Date(data.endDate), {
    message: 'Ngày bắt đầu không được lớn hơn ngày kết thúc',
    path: ['endDate'],
  })
  .refine(
    data => {
      if (data.type === Promotion.TYPES.VOUCHER) {
        return Boolean(data.voucherCode && data.voucherCode.length > 0);
      }
      return true;
    },
    {
      message: 'Khuyến mãi loại VOUCHER bắt buộc phải có mã voucher',
      path: ['voucherCode'],
    }
  );

export const updatePromotionSchema = z
  .object({
    name: z.string().trim().min(2).max(255).optional(),
    type: z.enum(validTypes).optional(),
    voucherCode: z.string().trim().max(50).transform(val => val.toUpperCase()).nullish(),
    categoryId: z.number().int().positive().nullish(),
    productId: z.number().int().positive().nullish(),
    branchId: z.number().int().positive().nullish(),
    discountPercentage: z.number().int().min(0).max(100).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày bắt đầu phải đúng định dạng YYYY-MM-DD').optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày kết thúc phải đúng định dạng YYYY-MM-DD').optional(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật',
  });

export const promotionCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã khuyến mãi là bắt buộc' })
    .trim()
    .min(1, 'Mã khuyến mãi không được để trống')
    .transform(val => val.toUpperCase()),
});

export const voucherCodeParamSchema = z.object({
  voucherCode: z
    .string({ requiredError: 'Mã voucher là bắt buộc' })
    .trim()
    .min(1, 'Mã voucher không được để trống')
    .transform(val => val.toUpperCase()),
});