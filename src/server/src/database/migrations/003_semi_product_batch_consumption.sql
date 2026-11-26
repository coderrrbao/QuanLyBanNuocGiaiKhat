CREATE TABLE IF NOT EXISTS semi_product_batch_consumption (
    consumption_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_id INT NOT NULL REFERENCES semi_product_batch (batch_id) ON DELETE RESTRICT,
    recipe_detail_id INT REFERENCES recipe_detail (recipe_detail_id) ON DELETE SET NULL,
    component_type VARCHAR(20) NOT NULL CHECK (component_type IN ('INGREDIENT', 'semiProduct')),
    ingredient_id INT DEFAULT NULL REFERENCES ingredient (ingredient_id) ON DELETE RESTRICT,
    component_semi_product_id INT DEFAULT NULL REFERENCES semi_product (semi_product_id) ON DELETE RESTRICT,
    component_name_snapshot VARCHAR(255) NOT NULL,
    component_unit_snapshot VARCHAR(20) NOT NULL,
    counter_id INT DEFAULT NULL REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
    source_semi_batch_id INT DEFAULT NULL REFERENCES semi_product_batch (batch_id) ON DELETE RESTRICT,
    quantity NUMERIC(10, 4) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(18, 4) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
    reversed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    reversal_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_semi_batch_consumption_source CHECK (
        (
            component_type = 'INGREDIENT'
            AND ingredient_id IS NOT NULL
            AND component_semi_product_id IS NULL
            AND counter_id IS NOT NULL
            AND source_semi_batch_id IS NULL
        )
        OR (
            component_type = 'semiProduct'
            AND ingredient_id IS NULL
            AND component_semi_product_id IS NOT NULL
            AND counter_id IS NULL
            AND source_semi_batch_id IS NOT NULL
        )
    )
);

CREATE INDEX IF NOT EXISTS idx_semi_batch_consumption_batch
    ON semi_product_batch_consumption (batch_id, reversed_at);
