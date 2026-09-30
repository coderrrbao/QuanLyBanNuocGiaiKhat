import { z } from 'zod';

export const createCustomerSchema = z.object({
  phoneNumber: z
    .string({ requiredError: 'Số điện thoại khách hàng không được để trống' })
    .trim()
    .regex(/(84|0[3|5|7|8|9])+([0-9]{8})\b/, 'Số điện thoại không đúng định dạng hợp lệ'),

  fullName: z
    .string()
    .trim()
    .min(2, 'Họ tên phải có ít nhất 2 ký tự')
    .max(100, 'Họ tên không được vượt quá 100 ký tự')
    .nullish(),

  gender: z
    .enum(['male', 'female', 'other'], {
      errorMap: () => ({ message: 'Giới tính chỉ có thể là male, female hoặc other' }),
    })
    .nullish(),

  tierId: z.number().int().positive('Mã hạng thành viên không hợp lệ').nullish(),
});

export const updateCustomerSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100).nullish(),
    gender: z.enum(['male', 'female', 'other']).nullish(),
    tierId: z.number().int().positive().nullish(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật',
  });

export const customerPhoneParamSchema = z.object({
  phone: z
    .string({ requiredError: 'Số điện thoại là bắt buộc' })
    .trim()
    .regex(/(84|0[3|5|7|8|9])+([0-9]{8})\b/, 'Số điện thoại không đúng định dạng hợp lệ'),
});