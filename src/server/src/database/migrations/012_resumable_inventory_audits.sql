ALTER TABLE inventory_audit_ticket
    DROP CONSTRAINT IF EXISTS inventory_audit_ticket_processing_status_check;

ALTER TABLE inventory_audit_ticket
    ADD CONSTRAINT inventory_audit_ticket_processing_status_check
    CHECK (processing_status IN ('draft', 'pending', 'completed', 'cancelled'));

ALTER TABLE inventory_audit_detail
    ALTER COLUMN physical_quantity DROP NOT NULL;

ALTER TABLE counter_inventory_audit_ticket
    DROP CONSTRAINT IF EXISTS counter_inventory_audit_ticket_processing_status_check;

ALTER TABLE counter_inventory_audit_ticket
    ADD CONSTRAINT counter_inventory_audit_ticket_processing_status_check
    CHECK (processing_status IN ('draft', 'pending', 'completed', 'cancelled'));

ALTER TABLE counter_inventory_audit_detail
    ALTER COLUMN physical_quantity DROP NOT NULL;
