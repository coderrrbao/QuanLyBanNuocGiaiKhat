import db from '../config/database.js';
import { ProductEntity, Category } from './product.entity.js';


export class ProductRepository {
    findByCode = async (productCode) => {
        const query = `with
    product_target as (
        select p.*, c.category_code, c.category_name
        from product p
            INNER JOIN category c on c.category_id = p.category_id
        where
            p.product_code = $1
    ),
    product_size_target as (
        select ps.product_id, json_agg(
                json_build_object(
                    'size_code', ps.size_code, 'size_name', ps.size_name, 'extra_price', ps.extra_price, 'ingredient_percentage', ps.ingredient_percentage
                )
            ) as sizes
        from
            product_size ps
            inner join product_target pt on pt.product_id = ps.product_id
        group by
            ps.product_id
    ),

    product_recipe_target as(
	select pt.product_id,
    json_build_object
    (
        'recipe_code', r.recipe_code,
        'recipe_details', json_agg(
            json_build_object(
                'ingredient_code', i.ingredient_code,
                'ingredient_name', i.ingredient_name,
                'unit', i.unit,
                'quantity', rd.quantity

            ))
    ) as recipe
	from product_target pt
	inner join recipe r on r.product_id = pt.product_id
    inner join recipe_detail rd on rd.recipe_id = r.recipe_id
    inner join ingredient i on i.ingredient_id = rd.ingredient_id
    GROUP BY pt.product_id, r.recipe_code
)

select jsonb_build_object(
    'product_code', pt.product_code,
    'product_name', pt.product_name,
    'product_type', pt.product_type,
    'image_url', pt.image_url,
    'category', jsonb_build_object(
        'category_id', pt.category_id,
        'category_code', pt.category_code,
        'category_name', pt.category_name
    ),
    'volume', pt.volume,
    'unit', pt.unit,
    'price', pt.price,
    'sizes', pst.sizes,
    'recipe', prt.recipe
) as result
from product_target pt
left join product_size_target pst on pst.product_id = pt.product_id
left join product_recipe_target prt on prt.product_id = pt.product_id`;

        const { rows } = await db.query(query, [productCode]);
        return rows[0].result;
    }

    findAll = async () => {
        const query = `with
    product_target as (
        select p.*, c.category_code, c.category_name
        from product p
            INNER JOIN category c on c.category_id = p.category_id
    ),
    product_size_target as (
        select ps.product_id, json_agg(
                json_build_object(
                    'size_code', ps.size_code, 'size_name', ps.size_name, 'extra_price', ps.extra_price, 'ingredient_percentage', ps.ingredient_percentage
                )
            ) as sizes
        from
            product_size ps
            inner join product_target pt on pt.product_id = ps.product_id
        group by
            ps.product_id
    ),
    product_recipe_target as (
        select pt.product_id, json_build_object(
                'recipe_code', r.recipe_code, 'recipe_details', json_agg(
                    json_build_object(
                        'ingredient_code', i.ingredient_code, 'ingredient_name', i.ingredient_name, 'unit', i.unit, 'quantity', rd.quantity
                    )
                )
            ) as recipe
        from
            product_target pt
            inner join recipe r on r.product_id = pt.product_id
            inner join recipe_detail rd on rd.recipe_id = r.recipe_id
            inner join ingredient i on i.ingredient_id = rd.ingredient_id
        GROUP BY
            pt.product_id,
            r.recipe_code
    )

select jsonb_build_object(
    'product_code', pt.product_code,
    'product_name', pt.product_name,
    'product_type', pt.product_type,
    'image_url', pt.image_url,
    'category', jsonb_build_object(
        'category_id', pt.category_id,
        'category_code', pt.category_code,
        'category_name', pt.category_name
    ),
    'volume', pt.volume,
    'unit', pt.unit,
    'price', pt.price,
    'sizes', pst.sizes,
    'recipe', prt.recipe
) as result
from product_target pt
left join product_size_target pst on pst.product_id = pt.product_id
left join product_recipe_target prt on prt.product_id = pt.product_id
`;

        const { rows } = await db.query(query);
        return rows.map(row => row.result);
    }

    create = async (productEntity) => {
        const client = await db.getClient();
        try{
            await client.query('BEGIN');
            const categoryId = productEntity.category ? productEntity.category.categoryId : null;
            const resultProductInsert = await client.query('INSERT INTO product(product_code, product_name, product_type, category_id, unit, price, volume, image_url) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) returning product_id' , [productEntity.productCode, productEntity.productName, productEntity.productType, categoryId, productEntity.unit, productEntity.price, productEntity.volume, productEntity.imageUrl])
            
            let querySize = '';
            for (const size of productEntity.sizes){
                querySize += `INSERT INTO product_size (product_id, size_name, extra_price, ingredient_percentage) VALUES (${resultProductInsert.rows[0].product_id}, ${size.sizeName}, ${size.extraPrice}, ${size.ingredientPercentage})`;
            }
            await client.query(querySize);

            

            await client.query('COMMIT');
        }
        catch(error){
            client.query('ROLLBACK');
        }
        finally{
            client.release();
        }
    }
}

