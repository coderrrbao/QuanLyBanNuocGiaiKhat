import { Router } from 'express';
import { ToppingController } from './topping.controller.js';
import { requireAdmin } from '../../common/middleware/adminOnly.middleware.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createToppingSchema,
    updateToppingSchema,
    toppingCodeParamSchema,
} from './topping.validation.js';

const router = Router();
const controller = new ToppingController();

router.get('/', controller.getAll);
router.get('/:code', validationPayload({ params: toppingCodeParamSchema }), controller.getByCode);

router.post('/', validationPayload({ body: createToppingSchema }), requireAdmin, controller.create);
router.put(
    '/:code',
    validationPayload({ params: toppingCodeParamSchema, body: updateToppingSchema }),
    requireAdmin,
    controller.update
);
router.delete('/:code', validationPayload({ params: toppingCodeParamSchema }), requireAdmin, controller.deleteByCode);

export default router;