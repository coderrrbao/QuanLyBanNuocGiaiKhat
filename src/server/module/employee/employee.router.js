import { Router } from 'express';
import { EmployeeController } from './employee.controller.js';
import { requireAdmin } from '../../common/middleware/adminOnly.middleware.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createEmployeeSchema,
    updateEmployeeSchema,
    changePinSchema,
    loginPosSchema,
    employeeCodeParamSchema,
} from './employee.validation.js';

const router = Router();
const controller = new EmployeeController();

// pos
router.post('/pos-login', validationPayload({ body: loginPosSchema }), controller.loginPos);


// admin
router.get('/', requireAdmin, controller.getAll);
router.get('/:code', validationPayload({ params: employeeCodeParamSchema }), requireAdmin, controller.getByCode);
router.post('/', validationPayload({ body: createEmployeeSchema }), requireAdmin, controller.create);
router.put(
    '/:code',
    validationPayload({ params: employeeCodeParamSchema, body: updateEmployeeSchema }),
    requireAdmin,
    controller.update
);
router.patch(
    '/:code/pin',
    validationPayload({ params: employeeCodeParamSchema, body: changePinSchema }),
    controller.changePin
);
router.delete('/:code', validationPayload({ params: employeeCodeParamSchema }), requireAdmin, controller.deleteByCode);

export default router;