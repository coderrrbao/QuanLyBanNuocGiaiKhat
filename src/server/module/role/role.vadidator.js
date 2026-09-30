import { z } from 'zod';
import { Role } from './role.entity.js';

const validPlatforms = Object.values(Role.PLATFORMS);

export const createRoleSchema = z.object({
  code: z
    .string({ requiredError: 'Mã nhóm quyền không được để trống' })
    .trim()
    .min(2, 'Mã nhóm quyền phải có ít nhất 2 ký tự')
    .max(50, 'Mã nhóm quyền không được vượt quá 50 ký tự')
    .regex(/^[A-Z0-9_]+$/, 'Mã nhóm quyền chỉ gồm chữ hoa, số và dấu gạch dưới')
    .transform(val => val.toUpperCase()),

  name: z
    .string({ requiredError: 'Tên nhóm quyền không được để trống' })
    .trim()
    .min(2, 'Tên nhóm quyền phải có ít nhất 2 ký tự')
    .max(100, 'Tên nhóm quyền không được vượt quá 100 ký tự'),

  allowedPlatform: z
    .enum(validPlatforms, {
      errorMap: () => ({
        message: `Phạm vi áp dụng nhóm quyền không hợp lệ. Chỉ chấp nhận: ${validPlatforms.join(', ')}`,
      }),
    })
    .default(Role.PLATFORMS.POS),
});

export const updateRoleSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Tên nhóm quyền phải có ít nhất 2 ký tự')
      .max(100, 'Tên nhóm quyền không được vượt quá 100 ký tự')
      .optional(),

    allowedPlatform: z
      .enum(validPlatforms, {
        errorMap: () => ({
          message: `Phạm vi áp dụng nhóm quyền không hợp lệ. Chỉ chấp nhận: ${validPlatforms.join(', ')}`,
        }),
      })
      .optional(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật cho nhóm quyền',
  });

export const roleCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã nhóm quyền là bắt buộc' })
    .trim()
    .transform(val => val.toUpperCase()),
});