import { Inject, Injectable } from '@nestjs/common';
import { DATABASE } from '../../database/database.module.js';
import type { DatabaseClient } from '../../database/database.types.js';
import { requireRow } from '../../database/repositories/repository.helpers.js';
import {
  type ProductAllowedToppingRequest,
} from './product.validator.js';



@Injectable()
export class ProductAllowedTopping {
  product_id!: number;
  topping_id!: number;
  created_at!: Date | string;

  constructor(@Inject(DATABASE) private readonly database: DatabaseClient) {}

async findAllowedToppings() {
    const result = await this.database.query(
      `SELECT product_id AS "productId", topping_id AS "toppingId"
         FROM product_allowed_topping
        ORDER BY product_id, topping_id`,
    );
    return result.rows;
  }

async getAllowedTopping(productId: number, toppingId: number) {
    const result = await this.database.query(
      `SELECT product_id AS "productId", topping_id AS "toppingId"
         FROM product_allowed_topping
        WHERE product_id = $1 AND topping_id = $2`,
      [productId, toppingId],
    );
    return requireRow(result.rows, 'Allowed topping');
  }

async createAllowedTopping(input: ProductAllowedToppingRequest) {
    const result = await this.database.query(
      `INSERT INTO product_allowed_topping (product_id, topping_id)
       VALUES ($1, $2)
       ON CONFLICT (product_id, topping_id) DO NOTHING
       RETURNING product_id AS "productId", topping_id AS "toppingId"`,
      [input.productId, input.toppingId],
    );
    return result.rows[0]
      ?? this.getAllowedTopping(input.productId, input.toppingId);
  }

async updateAllowedTopping(
    currentProductId: number,
    currentToppingId: number,
    input: ProductAllowedToppingRequest,
  ) {
    const result = await this.database.query(
      `UPDATE product_allowed_topping
          SET product_id = $1, topping_id = $2
        WHERE product_id = $3 AND topping_id = $4
        RETURNING product_id AS "productId", topping_id AS "toppingId"`,
      [input.productId, input.toppingId, currentProductId, currentToppingId],
    );
    return requireRow(result.rows, 'Allowed topping');
  }

async deleteAllowedTopping(productId: number, toppingId: number) {
    const result = await this.database.query(
      `DELETE FROM product_allowed_topping
        WHERE product_id = $1 AND topping_id = $2
        RETURNING product_id AS "productId", topping_id AS "toppingId"`,
      [productId, toppingId],
    );
    return requireRow(result.rows, 'Allowed topping');
  }

}
