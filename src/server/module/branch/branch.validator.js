import { z } from 'zod';

const phoneRegex = /^(0[2|3|5|7|8|9])[0-9]{8,9}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;

export const createBranchSchema = z.object({
  name: z
    .string({ requiredError: 'Tên chi nhánh không được để trống' })
    .trim()
    .min(2, 'Tên chi nhánh phải có ít nhất 2 ký tự')
    .max(255, 'Tên chi nhánh không được vượt quá 255 ký tự'),

  address: z
    .string({ requiredError: 'Địa chỉ chi nhánh không được để trống' })
    .trim()
    .min(5, 'Địa chỉ chi nhánh phải có ít nhất 5 ký tự'),

  phoneNumber: z.string().trim().regex(phoneRegex, 'Số điện thoại chi nhánh không hợp lệ').nullish(),
  taxCode: z.string().trim().max(50, 'Mã số thuế không quá 50 ký tự').nullish(),
  legalEntityName: z.string().trim().max(255).nullish(),

  taxDeclarationModel: z.enum(['DEDUCTION', 'DIRECT'], {
    errorMap: () => ({ message: 'Phương pháp tính thuế phải là DEDUCTION hoặc DIRECT' }),
  }).default('DEDUCTION'),

  taxPeriodType: z.enum(['QUARTER', 'MONTH'], {
    errorMap: () => ({ message: 'Kỳ kê khai thuế phải là QUARTER hoặc MONTH' }),
  }).default('QUARTER'),

  defaultVatRate: z.number().min(0, 'Thuế suất VAT mặc định không được âm').default(8.0),
  isPricesVatInclusive: z.boolean().default(true),

  defaultInitialBalance: z.number().min(0, 'Tiền đầu ca mặc định không được âm').default(0),

  openingTime: z
    .string()
    .regex(timeRegex, 'Giờ mở cửa phải đúng định dạng HH:mm hoặc HH:mm:ss')
    .default('07:00:00'),

  closingTime: z
    .string()
    .regex(timeRegex, 'Giờ đóng cửa phải đúng định dạng HH:mm hoặc HH:mm:ss')
    .default('22:00:00'),

  isCentralHub: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateBranchSchema = z
  .object({
    name: z.string().trim().min(2).max(255).optional(),
    address: z.string().trim().min(5).optional(),
    phoneNumber: z.string().trim().regex(phoneRegex).nullish(),
    taxCode: z.string().trim().max(50).nullish(),
    legalEntityName: z.string().trim().max(255).nullish(),
    taxDeclarationModel: z.enum(['DEDUCTION', 'DIRECT']).optional(),
    taxPeriodType: z.enum(['QUARTER', 'MONTH']).optional(),
    defaultVatRate: z.number().min(0).optional(),
    isPricesVatInclusive: z.boolean().optional(),
    defaultInitialBalance: z.number().min(0).optional(),
    openingTime: z.string().regex(timeRegex).optional(),
    closingTime: z.string().regex(timeRegex).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(data => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật',
  });

export const branchCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã chi nhánh là bắt buộc' })
    .trim()
    .min(1, 'Mã chi nhánh không được để trống')
    .transform(val => val.toUpperCase()),
});