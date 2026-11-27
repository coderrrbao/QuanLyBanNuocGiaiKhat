UPDATE work_shift
   SET difference_status = 'NONE'
 WHERE difference_status = 'deductSalary';

ALTER TABLE work_shift
    DROP CONSTRAINT IF EXISTS work_shift_difference_status_check;

ALTER TABLE work_shift
    ADD CONSTRAINT work_shift_difference_status_check
    CHECK (difference_status IN ('NONE', 'PENDING', 'storeExpense', 'refundCustomer'));
