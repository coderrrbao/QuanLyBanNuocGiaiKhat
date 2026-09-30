import express from 'express';
const app = express();

import productRouter from './module/product/product.router.js';
import toppingRouter from './module/topping/topping.router.js';
import employeeRouter from './module/employee/employee.router.js';
import branchRouter from './module/branch/branch.router.js';
import customerRouter from './module/customer/customer.router.js';
import invoiceRouter from './module/invoice/invoice.router.js';
import membershipTierRouter from './module/membershipTier/membershipTier.router.js';
import promotionRouter from './module/promotion/promotion.router.js';
import roleRouter from './module/role/role.router.js';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/product', productRouter);
app.use('/topping', toppingRouter);
app.use('/employee', employeeRouter);
app.use('/branch', branchRouter);
app.use('/customer', customerRouter);
app.use('/invoice', invoiceRouter);
app.use('/membership-tiers', membershipTierRouter);
app.use('/promotions', promotionRouter);
app.use('/roles', roleRouter);

app.use((req, res) => {
    res.status(404).json({ status: 'error', message: 'Không tìm thấy endpoint.' });
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    const statusCode = error.statusCode ?? error.status ?? 500;
    const isExpectedError = error.isOperational || error.name === 'ZodError' || statusCode < 500;
    return res.status(statusCode).json({
        status: 'error',
        message: isExpectedError ? error.message : 'Đã xảy ra lỗi máy chủ.',
        ...(error.errorCode && { errorCode: error.errorCode }),
        ...(error.details && { details: error.details }),
    });
});

app.listen(3000);