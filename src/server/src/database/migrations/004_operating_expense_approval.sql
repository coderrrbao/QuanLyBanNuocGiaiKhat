ALTER TABLE operating_expense
    ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    ADD COLUMN IF NOT EXISTS created_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS created_by_name_snapshot VARCHAR(100),
    ADD COLUMN IF NOT EXISTS reviewed_by_id INT REFERENCES employee (employee_id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS reviewed_by_name_snapshot VARCHAR(100),
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE DEFAULT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
          FROM pg_constraint
         WHERE conname = 'chk_operating_expense_approval_status'
           AND conrelid = 'operating_expense'::regclass
    ) THEN
        ALTER TABLE operating_expense
            ADD CONSTRAINT chk_operating_expense_approval_status
            CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED'));
    END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_expense_approval_branch
    ON operating_expense (branch_id, approval_status, expense_date DESC)
    WHERE deleted_at IS NULL;
