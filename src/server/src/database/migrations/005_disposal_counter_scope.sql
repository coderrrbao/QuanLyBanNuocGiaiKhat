ALTER TABLE inventory_disposal_ticket
    ADD COLUMN IF NOT EXISTS inventory_scope VARCHAR(20) NOT NULL DEFAULT 'BRANCH';

ALTER TABLE inventory_disposal_detail
    ADD COLUMN IF NOT EXISTS counter_id INT DEFAULT NULL
        REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conname = 'chk_inventory_disposal_scope'
           AND conrelid = 'inventory_disposal_ticket'::regclass
    ) THEN
        ALTER TABLE inventory_disposal_ticket
            ADD CONSTRAINT chk_inventory_disposal_scope
            CHECK (inventory_scope IN ('BRANCH', 'COUNTER'));
    END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_inventory_disposal_detail_counter
    ON inventory_disposal_detail (counter_id)
    WHERE counter_id IS NOT NULL;
