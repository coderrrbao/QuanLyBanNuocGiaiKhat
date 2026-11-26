ALTER TABLE work_shift
    DROP COLUMN IF EXISTS terminal_id;

ALTER TABLE invoice
    DROP COLUMN IF EXISTS terminal_id;

ALTER TABLE system_audit_log
    DROP COLUMN IF EXISTS terminal_id;

DROP TABLE IF EXISTS pos_terminal;
