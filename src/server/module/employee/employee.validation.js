import { z } from 'zod';

const phoneRegex = /^(0[3|5|7|8|9])[0-9]{8}$/;

export const createEmployeeSchema = z.object({
  fullName: z
    .string({ requiredError: 'Họ và tên nhân viên không được để trống' })
    .trim()
    .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
    .max(100, 'Họ và tên không được vượt quá 100 ký tự'),

  phoneNumber: z
    .string({ requiredError: 'Số điện thoại không được để trống' })
    .trim()
    .regex(phoneRegex, 'Số điện thoại không đúng định dạng di động Việt Nam (10 chữ số)'),

  pinCode: z
    .string({ requiredError: 'Mã PIN đăng nhập không được để trống' })
    .trim()
    .regex(/^\d{4,6}$/, 'Mã PIN phải bao gồm từ 4 đến 6 chữ số'),

  roleId: z
    .number({ requiredError: 'Vai trò nhân viên là bắt buộc' })
    .int('Mã vai trò phải là số nguyên')
    .positive('Mã vai trò không hợp lệ'),

  branchId: z.number().int('Mã chi nhánh phải là số nguyên').positive('Mã chi nhánh không hợp lệ').nullish(),

  gender: z.enum(['male', 'female', 'other'], {
    errorMap: () => ({ message: 'Giới tính chỉ có thể là male, female hoặc other' }),
  }).nullish(),

  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh phải có định dạng YYYY-MM-DD')
    .nullish(),

  imageUrl: z.string().url('Đường dẫn ảnh đại diện không đúng định dạng URL').nullish(),
});

export const updateEmployeeSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).optional(),
    roleId: z.number().int().positive().optional(),
    branchId: z.number().int().positive().nullish(),
    gender: z.enum(['male', 'female', 'other']).nullish(),
    dob: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish(),
    imageUrl: z.string().url().nullish(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật',
  });

export const changePinSchema = z.object({
  oldPin: z
    .string({ requiredError: 'Mã PIN cũ không được để trống' })
    .regex(/^\d{4,6}$/, 'Mã PIN cũ phải gồm từ 4 đến 6 chữ số'),
  newPin: z
    .string({ requiredError: 'Mã PIN mới không được để trống' })
    .regex(/^\d{4,6}$/, 'Mã PIN mới phải gồm từ 4 đến 6 chữ số'),
}).refine(data => data.oldPin !== data.newPin, {
  message: 'Mã PIN mới không được trùng với mã PIN hiện tại',
  path: ['newPin'],
});

export const loginPosSchema = z.object({
  phoneNumber: z
    .string({ requiredError: 'Số điện thoại không được để trống' })
    .trim()
    .regex(phoneRegex, 'Số điện thoại không đúng định dạng'),
  pinCode: z
    .string({ requiredError: 'Mã PIN không được để trống' })
    .trim()
    .min(1, 'Mã PIN không được để trống'),
});

export const employeeCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã nhân viên là bắt buộc' })
    .trim()
    .min(1, 'Mã nhân viên không được để trống')
    .transform(val => val.toUpperCase()),
});