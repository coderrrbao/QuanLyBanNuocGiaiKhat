import express from 'express';
import { productController } from './product.controller.js';


const router = express.Router();

router.get('/:code', productController.getProductByCode);

export default router;