import { Router } from 'express';
import { BranchController } from './branch.controller.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createBranchSchema,
    updateBranchSchema,
    branchCodeParamSchema,
} from './branch.validator.js';

const router = Router();
const controller = new BranchController();

router.get('/', controller.getAll);
router.get('/:code', validationPayload({ params: branchCodeParamSchema }), controller.getByCode);

router.post('/', validationPayload({ body: createBranchSchema }), controller.create);
router.put(
    '/:code',
    validationPayload({ params: branchCodeParamSchema, body: updateBranchSchema }),
    controller.update
);
router.delete('/:code', validationPayload({ params: branchCodeParamSchema }), controller.deleteByCode);

export default router;