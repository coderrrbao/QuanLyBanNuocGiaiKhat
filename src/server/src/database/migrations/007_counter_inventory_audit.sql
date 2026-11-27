CREATE TABLE IF NOT EXISTS counter_inventory_audit_ticket (
    ticket_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_code VARCHAR(50) NOT NULL UNIQUE,
    branch_id INT NOT NULL REFERENCES branch (branch_id) ON DELETE RESTRICT,
    audit_time TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    employee_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    confirmed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    note TEXT,
    processing_status VARCHAR(50) NOT NULL DEFAULT 'pending'
        CHECK (processing_status IN ('pending', 'completed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS counter_inventory_audit_detail (
    detail_id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ticket_id INT NOT NULL
        REFERENCES counter_inventory_audit_ticket (ticket_id) ON DELETE CASCADE,
    counter_id INT NOT NULL
        REFERENCES counter_inventory (counter_id) ON DELETE RESTRICT,
    item_name_snapshot VARCHAR(255) NOT NULL,
    item_unit_snapshot VARCHAR(20) NOT NULL,
    book_quantity NUMERIC(10, 2) NOT NULL CHECK (book_quantity >= 0),
    physical_quantity NUMERIC(10, 2) NOT NULL CHECK (physical_quantity >= 0),
    difference_quantity NUMERIC(10, 2) GENERATED ALWAYS AS (
        physical_quantity - book_quantity
    ) STORED,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_counter_inventory_audit_detail UNIQUE (ticket_id, counter_id)
);

CREATE INDEX IF NOT EXISTS idx_counter_inventory_audit_branch_time
    ON counter_inventory_audit_ticket (branch_id, audit_time DESC);

CREATE INDEX IF NOT EXISTS idx_counter_inventory_audit_detail_counter
    ON counter_inventory_audit_detail (counter_id);

DROP TRIGGER IF EXISTS set_timestamp_counter_inventory_audit
    ON counter_inventory_audit_ticket;

CREATE TRIGGER set_timestamp_counter_inventory_audit
    BEFORE UPDATE ON counter_inventory_audit_ticket
    FOR EACH ROW EXECUTE FUNCTION trigger_set_timestamp();
