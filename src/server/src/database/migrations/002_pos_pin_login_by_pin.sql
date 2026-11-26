CREATE TABLE IF NOT EXISTS pos_pin_login_attempt (
    client_key VARCHAR(64) PRIMARY KEY,
    failed_attempts INT NOT NULL DEFAULT 0 CHECK (failed_attempts >= 0),
    locked_until TIMESTAMP WITH TIME ZONE DEFAULT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1
          FROM information_schema.columns
         WHERE table_schema = current_schema()
           AND table_name = 'pos_pin_login_attempt'
           AND column_name = 'employee_code'
    ) THEN
        DELETE FROM pos_pin_login_attempt;
        ALTER TABLE pos_pin_login_attempt RENAME COLUMN employee_code TO client_key;
        ALTER TABLE pos_pin_login_attempt ALTER COLUMN client_key TYPE VARCHAR(64);
    END IF;
END
$$;
