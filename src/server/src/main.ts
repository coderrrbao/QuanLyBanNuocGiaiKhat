import 'reflect-metadata';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import express from 'express';
import path from 'node:path';
import { AppModule } from './app.module.js';
import { ApiExceptionFilter } from './common/filters/api-exception.filter.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bodyParser: false });
  const allowedOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:3001,http://localhost:3002')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);
  app.enableCors({
    origin: allowedOrigins,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Branch-Code'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use('/access/img', express.static(path.resolve(process.cwd(), 'access', 'img')));
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalPipes(new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    transformOptions: { enableImplicitConversion: true },
    exceptionFactory: errors => {
      const labels: Record<string, string> = {
        branchCode: 'Mã chi nhánh',
        invoiceCode: 'Mã hóa đơn',
        employeeCode: 'Mã nhân viên',
        customerCode: 'Mã khách hàng',
        ingredientCode: 'Mã nguyên liệu',
        supplierCode: 'Mã nhà cung cấp',
        roleCode: 'Mã vai trò',
        productCode: 'Mã sản phẩm',
        semiProductCode: 'Mã bán thành phẩm',
        recipeCode: 'Mã công thức',
        toppingCode: 'Mã topping',
        username: 'Tên đăng nhập',
        name: 'Tên',
        fullName: 'Họ và tên',
        supplierName: 'Tên nhà cung cấp',
        ingredientName: 'Tên nguyên liệu',
        semiProductName: 'Tên bán thành phẩm',
        branchNameSnapshot: 'Tên chi nhánh',
        employeeNameSnapshot: 'Tên nhân viên',
        customerNameSnapshot: 'Tên khách hàng',
        customerPhoneSnapshot: 'Số điện thoại khách hàng',
        phoneNumber: 'Số điện thoại',
        phone: 'Số điện thoại',
        email: 'Email',
        pinCode: 'Mã PIN',
        dob: 'Ngày sinh',
        date: 'Ngày',
        startDate: 'Ngày bắt đầu',
        endDate: 'Ngày kết thúc',
        expenseDate: 'Ngày chi',
        effectiveDate: 'Ngày áp dụng',
        amount: 'Số tiền',
        cashReceived: 'Tiền khách đưa',
        defaultInitialBalance: 'Số tiền đầu ca',
        price: 'Giá',
        unitCost: 'Đơn giá',
        totalAmount: 'Tổng tiền',
        discountAmount: 'Tiền giảm giá',
        finalAmount: 'Thành tiền',
        manualDiscountReason: 'Lý do giảm giá',
        paymentMethod: 'Phương thức thanh toán',
        quantity: 'Số lượng',
        remainingQuantity: 'Số lượng còn lại',
        batchStandardOutput: 'Sản lượng chuẩn',
        discountPercentage: 'Phần trăm giảm',
        hourlyWage: 'Mức lương theo giờ',
        roleId: 'Vai trò',
        branchId: 'Chi nhánh',
        employeeId: 'Nhân viên',
        customerId: 'Khách hàng',
        productId: 'Sản phẩm',
        ingredientId: 'Nguyên liệu',
        supplierId: 'Nhà cung cấp',
        tierId: 'Hạng thành viên',
        unit: 'Đơn vị tính',
        address: 'Địa chỉ',
        contactPerson: 'Người liên hệ',
        bankAccountNumber: 'Số tài khoản',
        bankName: 'Tên ngân hàng',
        fromDate: 'Từ ngày',
        toDate: 'Đến ngày',
        openingTime: 'Giờ mở cửa',
        closingTime: 'Giờ đóng cửa',
        imageUrl: 'Đường dẫn ảnh',
        note: 'Ghi chú',
        reason: 'Lý do',
        cancelReason: 'Lý do hủy hóa đơn',
        details: 'Danh sách mặt hàng',
        items: 'Danh sách mặt hàng',
      };
      const details = errors.flatMap(error => Object.entries(error.constraints ?? {}).map(([constraint, message]) => {
        const field = labels[error.property] ?? error.property;
        let userMessage = message;
        if (constraint === 'isEmail') userMessage = `${field} không đúng định dạng email.`;
        else if (constraint === 'matches') userMessage = `${field} không đúng định dạng.`;
        else if (constraint === 'min') userMessage = `${field} phải lớn hơn hoặc bằng giá trị tối thiểu cho phép.`;
        else if (constraint === 'max') userMessage = `${field} vượt quá giá trị tối đa cho phép.`;
        else if (constraint === 'minLength') userMessage = `${field} không được để trống hoặc quá ngắn.`;
        else if (constraint === 'maxLength') userMessage = `${field} vượt quá độ dài cho phép.`;
        else if (constraint === 'isNotEmpty') userMessage = `${field} không được để trống.`;
        else if (constraint === 'isInt') userMessage = `${field} phải là số nguyên.`;
        else if (constraint === 'isNumber') userMessage = `${field} phải là số hợp lệ.`;
        else if (constraint === 'isArray') userMessage = `${field} phải là danh sách.`;
        else if (constraint === 'arrayMinSize') userMessage = `${field} phải có ít nhất một phần tử.`;
        else if (constraint === 'isUrl') userMessage = `${field} không phải là đường dẫn hợp lệ.`;
        else if (constraint === 'isIn') userMessage = `${field} có giá trị không được hỗ trợ.`;
        else if (constraint === 'isBoolean') userMessage = `${field} phải là true hoặc false.`;
        else if (constraint === 'isDateString') userMessage = `${field} phải là ngày hợp lệ.`;
        else if (constraint === 'isString') userMessage = `${field} phải là chuỗi ký tự.`;
        return { field: error.property, message: userMessage };
      }));
      const message = details.length > 0
        ? details.map(detail => detail.message).join('; ')
        : 'Dữ liệu gửi lên không hợp lệ.';
      return new BadRequestException({ status: 'error', message, details });
    },
  }));
  app.enableShutdownHooks();

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
}

void bootstrap();
