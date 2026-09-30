import { z } from 'zod';

export const createToppingSchema = z
  .object({
    name: z
      .string({ requiredError: 'Tên topping không được để trống' })
      .trim()
      .min(1, 'Tên topping phải có ít nhất 1 ký tự')
      .max(100, 'Tên topping không được vượt quá 100 ký tự'),

    price: z
      .number({ requiredError: 'Giá bán topping không được để trống' })
      .min(0, 'Giá bán topping không được âm'),

    itemType: z.enum(['semiProduct', 'INGREDIENT'], {
      errorMap: () => ({ message: 'Nguồn topping phải là semiProduct hoặc INGREDIENT' }),
    }),

    semiProductId: z.number().int('Mã bán thành phẩm phải là số nguyên').positive().nullish(),
    ingredientId: z.number().int('Mã nguyên liệu phải là số nguyên').positive().nullish(),

    standardQuantity: z
      .number({ requiredError: 'Định lượng chuẩn không được để trống' })
      .positive('Định lượng chuẩn phải lớn hơn 0'),

    isActive: z.boolean().default(true),
  })
  .refine(
    data =>
      (data.itemType === 'semiProduct' && !!data.semiProductId && !data.ingredientId) ||
      (data.itemType === 'INGREDIENT' && !!data.ingredientId && !data.semiProductId),
    { message: 'Topping phải chọn nguồn trừ kho từ đúng một loại: Bán thành phẩm hoặc Nguyên liệu' }
  );

export const updateToppingSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    price: z.number().min(0, 'Giá topping không được âm').optional(),
    itemType: z.enum(['semiProduct', 'INGREDIENT']).optional(),
    semiProductId: z.number().int().positive().nullish(),
    ingredientId: z.number().int().positive().nullish(),
    standardQuantity: z.number().positive('Định lượng chuẩn phải lớn hơn 0').optional(),
    isActive: z.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật',
  });

export const toppingCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã topping là bắt buộc' })
    .trim()
    .min(1, 'Mã topping không được để trống')
    .transform(val => val.toUpperCase()),
});