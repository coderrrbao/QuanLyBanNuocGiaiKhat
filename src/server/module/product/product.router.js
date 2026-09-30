import { Router } from 'express';
import { ProductController } from './product.controller.js';
import { requireAdmin } from '../../common/middleware/adminOnly.middleware.js';
import { validationPayload } from '../../common/middleware/validationPayload.js';
import {
  createProductSchema,
  updateProductSchema,
  productCodeParamSchema,
} from './product.validator.js';

const router = Router();
const controller = new ProductController();

router.get('/', controller.getAll);

router.get(
  '/:code',
  validationPayload({ params: productCodeParamSchema }),
  controller.getByCode
);

router.post(
  '/',
  validationPayload({ body: createProductSchema }),
  requireAdmin,
  controller.create
);

router.put(
  '/:code',
  validationPayload({ params: productCodeParamSchema, body: updateProductSchema }),
  requireAdmin,
  controller.update
);

router.delete(
  '/:code',
  validationPayload({ params: productCodeParamSchema }),
  requireAdmin,
  controller.deleteByCode
);

export default router;