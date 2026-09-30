import db from '../../config/database.js';
import { Topping } from './topping.entity.js';

const toppingSelect = `
	SELECT
		t.*,
		sp.semi_product_code,
		sp.semi_product_name,
		i.ingredient_code,
		i.ingredient_name
	FROM topping t
	LEFT JOIN semi_product sp ON t.semi_product_id = sp.semi_product_id
	LEFT JOIN ingredient i ON t.ingredient_id = i.ingredient_id
`;

export class ToppingRepository {
    create = async (data, client = db) => {
        const query = `
			INSERT INTO topping (
				topping_code, topping_name, price, item_type,
				semi_product_id, ingredient_id, standard_quantity, is_active
			)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
			RETURNING topping_code;
		`;
        await client.query(query, [
            data.code,
            data.name,
            data.price,
            data.itemType,
            data.semiProductId,
            data.ingredientId,
            data.standardQuantity,
            data.isActive,
        ]);
        return await this.findByCode(data.code, client);
    };

    findAll = async (client = db) => {
        const query = `${toppingSelect}
            WHERE t.deleted_at IS NULL
            ORDER BY t.topping_id DESC;
		`;
        const { rows } = await client.query(query);
        return rows.map(row => new Topping(row));
    };

    findByCode = async (code, client = db) => {
        const query = `${toppingSelect}
            WHERE t.topping_code = $1 AND t.deleted_at IS NULL
			LIMIT 1;
		`;
        const { rows } = await client.query(query, [code]);
        return rows.length ? new Topping(rows[0]) : null;
    };

    update = async (code, data, client = db) => {
        const query = `
			UPDATE topping
			SET
				topping_name = $1,
				price = $2,
				item_type = $3,
				semi_product_id = $4,
				ingredient_id = $5,
				standard_quantity = $6,
				is_active = $7,
				updated_at = CURRENT_TIMESTAMP
			WHERE topping_code = $8 AND deleted_at IS NULL
			RETURNING topping_code;
		`;
        const { rows } = await client.query(query, [
            data.name,
            data.price,
            data.itemType,
            data.semiProductId,
            data.ingredientId,
            data.standardQuantity,
            data.isActive,
            code,
        ]);
        if (!rows.length) return null;
        return await this.findByCode(code, client);
    };

    deleteByCode = async (code, client = db) => {
        const query = `
			UPDATE topping
			SET deleted_at = CURRENT_TIMESTAMP
			WHERE topping_code = $1 AND deleted_at IS NULL;
		`;
        const { rowCount } = await client.query(query, [code]);
        return rowCount > 0;
    };

    findAllowedByProductId = async (productId, client = db) => {
        const query = `${toppingSelect}
            INNER JOIN product_allowed_topping pat ON pat.topping_id = t.topping_id
            WHERE pat.product_id = $1
                AND t.deleted_at IS NULL
                AND t.is_active = TRUE
            ORDER BY t.topping_id ASC;
		`;
        const { rows } = await client.query(query, [productId]);
        return rows.map(row => new Topping(row));
    };
}
