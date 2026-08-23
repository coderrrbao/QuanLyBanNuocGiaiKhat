
import { productService, ProductService } from "./product.service.js";


class ProductController {
    #productService

    constructor(productService = new ProductService()) {
        this.#productService = productService;
    }

    getProductByCode = async (req, res, next) => {
        try {
            const { code } = req.params;
            const productEntity = await productService.getProductByCode(code);
            res.status(200).json({
                success: true,
                data: productEntity.toRawObject(),
            });
        } catch (error) {
            next(error);
        }
    }
    
}

export const productController = new ProductController();