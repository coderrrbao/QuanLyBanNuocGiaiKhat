import { z } from 'zod';

export const productCodeParamSchema = z.object({
  code: z
    .string({ requiredError: 'Mã sản phẩm là bắt buộc' })
    .trim()
    .min(1, 'Mã sản phẩm không được để trống')
    .transform((val) => val.toUpperCase()),
});

export const sizeItemSchema = z.object({
  sizeCode: z
    .string({ requiredError: 'Mã kích thước là bắt buộc' })
    .trim()
    .min(1, 'Mã kích thước không được để trống')
    .transform((val) => val.toUpperCase()),
  name: z
    .string({ requiredError: 'Tên kích thước không được để trống' })
    .trim()
    .min(1, 'Tên kích thước phải có ít nhất 1 ký tự'),
  extraPrice: z
    .number({ requiredError: 'Giá cộng thêm không được để trống' })
    .min(0, 'Giá cộng thêm của size không được âm')
    .default(0),
  ingredientPercentage: z
    .number({ requiredError: 'Tỷ lệ nguyên liệu không được để trống' })
    .int('Tỷ lệ nguyên liệu phải là số nguyên')
    .min(0, 'Tỷ lệ nguyên liệu không được âm')
    .default(100),
});

export const recipeDetailSchema = z
  .object({
    componentType: z.enum(['INGREDIENT', 'semiProduct'], {
      errorMap: () => ({
        message: 'Loại thành phần công thức phải là INGREDIENT hoặc semiProduct',
      }),
    }),
    ingredientCode: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .nullish(),
    semiProductCode: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .nullish(),
    quantity: z
      .number({ requiredError: 'Định lượng thành phần không được để trống' })
      .positive('Định lượng thành phần phải lớn hơn 0'),
    lossPercentage: z
      .number()
      .min(0, 'Hao hụt tối thiểu là 0%')
      .max(100, 'Hao hụt tối đa là 100%')
      .default(0),
    isOptional: z.boolean().default(false),
  })
  .refine(
    (item) =>
      (item.componentType === 'INGREDIENT' && !!item.ingredientCode && !item.semiProductCode) ||
      (item.componentType === 'semiProduct' && !!item.semiProductCode && !item.ingredientCode),
    {
      message: 'Thành phần công thức chỉ được chọn đúng một nguồn: Mã nguyên liệu hoặc Mã bán thành phẩm',
    }
  );

export const recipeSchema = z.object({
  note: z.string().trim().nullish(),
  details: z
    .array(recipeDetailSchema, {
      requiredError: 'Danh sách thành phần công thức không được để trống',
    })
    .min(1, 'Công thức chế biến phải có ít nhất 1 thành phần'),
});

export const branchPriceItemSchema = z.object({
  branchCode: z
    .string({ requiredError: 'Mã chi nhánh là bắt buộc' })
    .trim()
    .min(1, 'Mã chi nhánh không được để trống')
    .transform((val) => val.toUpperCase()),
  customPrice: z
    .number({ requiredError: 'Giá tùy biến không được để trống' })
    .min(0, 'Giá bán tùy biến của chi nhánh không được âm'),
});

export const createProductSchema = z
  .object({
    name: z
      .string({ requiredError: 'Tên sản phẩm không được để trống' })
      .trim()
      .min(2, 'Tên sản phẩm phải có ít nhất 2 ký tự')
      .max(255, 'Tên sản phẩm không được vượt quá 255 ký tự'),
    categoryCode: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .nullish(),
    price: z
      .number({ requiredError: 'Giá bán không được để trống' })
      .min(0, 'Giá bán không được âm'),
    outputVatRate: z
      .number()
      .min(0, 'Thuế suất VAT đầu ra không được âm')
      .default(8.0),
    type: z.enum(['packaged', 'processed'], {
      errorMap: () => ({
        message: 'Loại sản phẩm phải là: packaged (đóng gói) hoặc processed (pha chế)',
      }),
    }),
    imageUrl: z.string().url('Đường dẫn ảnh sản phẩm không đúng định dạng URL').nullish(),
    volume: z.number().int('Dung tích phải là số nguyên').min(0, 'Dung tích không được âm').nullish(),
    unit: z.string().trim().min(1, 'Đơn vị tính không được để trống').default('ly'),
    processingStatus: z
      .enum(['active', 'hidden'], {
        errorMap: () => ({ message: 'Trạng thái món chỉ có thể là active hoặc hidden' }),
      })
      .default('active'),
    sizes: z.array(sizeItemSchema).optional(),
    recipe: recipeSchema.optional(),
    allowedToppingCodes: z
      .array(
        z
          .string()
          .trim()
          .transform((val) => val.toUpperCase())
      )
      .optional(),
    branchPrices: z.array(branchPriceItemSchema).optional(),
  })
  .refine(
    (product) => {
      if (product.type === 'processed' && product.recipe && (!product.recipe.details || product.recipe.details.length === 0)) {
        return false;
      }
      return true;
    },
    {
      message: 'Món pha chế khi khai báo công thức bắt buộc phải có ít nhất một thành phần định lượng',
      path: ['recipe.details'],
    }
  );

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(2, 'Tên sản phẩm phải có ít nhất 2 ký tự').max(255).optional(),
    categoryCode: z
      .string()
      .trim()
      .transform((val) => val.toUpperCase())
      .nullish(),
    price: z.number().min(0, 'Giá bán không được âm').optional(),
    outputVatRate: z.number().min(0, 'Thuế suất VAT không được âm').optional(),
    type: z.enum(['packaged', 'processed']).optional(),
    imageUrl: z.string().url('Đường dẫn ảnh không đúng định dạng URL').nullish(),
    volume: z.number().int('Dung tích phải là số nguyên').min(0, 'Dung tích không được âm').nullish(),
    unit: z.string().trim().min(1).optional(),
    processingStatus: z.enum(['active', 'hidden']).optional(),
    sizes: z.array(sizeItemSchema).optional(),
    recipe: recipeSchema.optional(),
    allowedToppingCodes: z
      .array(
        z
          .string()
          .trim()
          .transform((val) => val.toUpperCase())
      )
      .optional(),
    branchPrices: z.array(branchPriceItemSchema).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Vui lòng cung cấp ít nhất một thông tin cần cập nhật cho sản phẩm',
  });