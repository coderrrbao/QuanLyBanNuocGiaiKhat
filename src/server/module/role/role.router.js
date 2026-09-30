
import { Router } from 'express';
import { RoleController } from './role.controller.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
    createRoleSchema,
    updateRoleSchema,
    roleCodeParamSchema,
} from './role.vadidator.js';

const router = Router();
const roleController = new RoleController();


router.post('/', validationPayload({ body: createRoleSchema }), roleController.create);
router.get('/', roleController.getAll);
router.get('/:code', validationPayload({ params: roleCodeParamSchema }), roleController.getByCode);
router.put(
    '/:code',
    validationPayload({ params: roleCodeParamSchema, body: updateRoleSchema }),
    roleController.update
);
router.delete('/:code', validationPayload({ params: roleCodeParamSchema }), roleController.deleteByCode);

export default router;