import { z } from 'zod';

export const createMembershipTierSchema = z.object({
  name: z
    .string({ requiredError: 'Tên hạng thành viên không được để trống' })
    .trim()
    .min(2, 'Tên hạng thành viên phải có ít nhất 2 ký tự')
    .max(100, 'Tên hạng thành viên không được vượt quá 100 ký tự'),

  discountPercentage: z
    .number()
    .int('Phần trăm chiết khấu phải là số nguyên')
    .min(0, 'Phần trăm chiết khấu tối thiểu là 0%')
    .max(100, 'Phần trăm chiết khấu tối đa là 100%')
    .default(0),

  minSpendingRequired: z
    .number()
    .min(0, 'Mức chi tiêu tích lũy tối thiểu không được âm')
    .default(0),
});

export const updateMembershipTierSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    discountPercentage: z.number().int().min(0).max(100).optional(),
    minSpendingRequired: z.number().min(0).optional(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một trường cần cập nhật cho hạng thành viên',
  });

export const tierCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã hạng thành viên là bắt buộc' })
    .trim()
    .min(1, 'Mã hạng thành viên không được để trống')
    .transform(val => val.toUpperCase()),
});