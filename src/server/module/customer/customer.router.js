import { Router } from 'express';
import { CustomerController } from './customer.controller.js';
import { requireAdmin } from '../../common/middleware/adminOnly.middleware.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createCustomerSchema,
    updateCustomerSchema,
    customerPhoneParamSchema,
} from './customer.validator.js';

const router = Router();
const controller = new CustomerController();

router.post(
    '/pos-lookup',
    validationPayload({ body: createCustomerSchema.pick({ phoneNumber: true }) }),
    controller.getOrCreateByPhone
);
router.get('/:phone', validationPayload({ params: customerPhoneParamSchema }), controller.getByPhone);
router.post('/', validationPayload({ body: createCustomerSchema }), controller.create);
router.put(
    '/:phone',
    validationPayload({ params: customerPhoneParamSchema, body: updateCustomerSchema }),
    controller.updateByPhone
);

// 2. Endpoint quản trị (Xem toàn bộ, xóa khách hàng)
router.get('/', requireAdmin, controller.getAll);
router.delete('/:phone', validationPayload({ params: customerPhoneParamSchema }), requireAdmin, controller.deleteByPhone);

export default router;