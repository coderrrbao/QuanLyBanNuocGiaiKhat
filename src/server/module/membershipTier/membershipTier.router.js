import { Router } from 'express';
import { MembershipTierController } from './membershipTier.controller.js';
import { requireAdmin } from '../../common/middleware/adminOnly.middleware.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createMembershipTierSchema,
    updateMembershipTierSchema,
    tierCodeParamSchema,
} from './membershipTier.validation.js';

const router = Router();
const controller = new MembershipTierController();

router.get('/', controller.getAll);
router.get('/:code', validationPayload({ params: tierCodeParamSchema }), controller.getByCode);

router.post('/', validationPayload({ body: createMembershipTierSchema }), requireAdmin, controller.create);
router.put(
    '/:code',
    validationPayload({ params: tierCodeParamSchema, body: updateMembershipTierSchema }),
    requireAdmin,
    controller.update
);
router.delete('/:code', validationPayload({ params: tierCodeParamSchema }), requireAdmin, controller.deleteByCode);

export default router;