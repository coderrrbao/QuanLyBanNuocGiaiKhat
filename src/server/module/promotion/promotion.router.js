import { Router } from 'express';
import { PromotionController } from './promotion.controller.js';
import { requireAdmin } from '../../common/middleware/adminOnly.middleware.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createPromotionSchema,
    updatePromotionSchema,
    promotionCodeParamSchema,
    voucherCodeParamSchema,
} from './promotion.vadidator.js';

const router = Router();
const controller = new PromotionController();

router.get('/', controller.getAll);
router.get(
    '/voucher/:voucherCode',
    validationPayload({ params: voucherCodeParamSchema }),
    controller.verifyVoucher
);
router.get('/:code', validationPayload({ params: promotionCodeParamSchema }), controller.getByCode);

router.post('/', validationPayload({ body: createPromotionSchema }), requireAdmin, controller.create);
router.put(
    '/:code',
    validationPayload({ params: promotionCodeParamSchema, body: updatePromotionSchema }),
    requireAdmin,
    controller.update
);
router.delete('/:code', validationPayload({ params: promotionCodeParamSchema }), requireAdmin, controller.deleteByCode);

export default router;