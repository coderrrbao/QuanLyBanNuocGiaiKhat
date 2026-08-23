import { ProductRepository } from './product.repository.js';
import { ProductEntity } from './product.entity.js';


export class ProductService {
    #productRepository

    constructor(productRepository = new ProductRepository()) {
        this.#productRepository = productRepository;
    }

    getProductByCode = async (code) => {
        try {
            const productRaw = await this.#productRepository.findByCode(code);
            return new ProductEntity(productRaw);
        } catch (error) {
            throw error;
        }
    }

    getProducts = async () => {
        try {
            const productsRaw = await this.#productRepository.findAll();
            return productsRaw.map(productRaw => new ProductEntity(productRaw));
        }
        catch (error) {
            throw error;
        }
    }
}

export const productService = new ProductService();