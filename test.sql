SELECT 
    p.product_id,
    p.product_code,
    p.product_name,
    p.price AS base_price,
    p.product_type,
    (
        SELECT json_agg(json_build_object('size', ps.size_name, 'extra', ps.extra_price, 'percent', ps.ingredient_percentage))
        FROM product_size ps 
        WHERE ps.product_id = p.product_id
    ) AS sizes,
    (
        SELECT json_agg(json_build_object('ingredient', ing.ingredient_name, 'qty', rd.quantity, 'unit', ing.unit))
        FROM recipe r
        JOIN recipe_detail rd ON r.recipe_id = rd.recipe_id
        JOIN ingredient ing ON rd.ingredient_id = ing.ingredient_id
        WHERE r.product_id = p.product_id
    ) AS recipe
FROM product p;