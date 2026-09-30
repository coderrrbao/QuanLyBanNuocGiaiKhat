import express from 'express';
import { InvoiceController } from './invoice.controller.js';
import { authenticate, authorize } from '../../common/middleware/auth.middleware.js';

const router = express.Router();
const invoiceController = new InvoiceController();

router.use(authenticate);


router.get(
    '/my-shift',
    authorize(['ADMIN', 'MANAGER', 'CASHIER', 'BARISTA']),
    invoiceController.getInvoicesByCurrentShift
);

router.get(
    '/',
    authorize(['MANAGER', 'ADMIN']),
    invoiceController.getAllInvoices
);

router.get(
    '/:invoiceCode',
    authorize(['ADMIN', 'MANAGER', 'CASHIER', 'BARISTA']),
    invoiceController.getInvoiceByCode
);


router.post(
    '/',
    authorize(['ADMIN', 'CASHIER', 'BARISTA']),
    invoiceController.create
);

router.put(
    '/:invoiceCode',
    authorize(['ADMIN']),
    invoiceController.updateInvoice
);

router.delete(
    '/:invoiceCode',
    authorize(['ADMIN']),
    invoiceController.deleteInvoice
);

export default router;