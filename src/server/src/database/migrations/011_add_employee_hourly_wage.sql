ALTER TABLE employee
  ADD COLUMN IF NOT EXISTS hourly_wage NUMERIC(18, 2)
  CHECK (hourly_wage >= 0);
