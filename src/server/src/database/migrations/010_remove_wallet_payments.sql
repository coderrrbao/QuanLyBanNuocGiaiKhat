BEGIN;

UPDATE customer customer
   SET total_spent = GREATEST(customer.total_spent - wallet.total_spent, 0)
  FROM (
    SELECT customer_id, SUM(final_amount) AS total_spent
      FROM invoice
     WHERE payment_method = 'WALLET'
       AND processing_status = 'paid'
       AND customer_id IS NOT NULL
     GROUP BY customer_id
  ) wallet
 WHERE customer.customer_id = wallet.customer_id;

DELETE FROM invoice
 WHERE payment_method = 'WALLET';

ALTER TABLE invoice
  DROP CONSTRAINT IF EXISTS invoice_payment_method_check;

ALTER TABLE invoice
  ADD CONSTRAINT invoice_payment_method_check
  CHECK (payment_method IN ('CASH', 'bankTransfer', 'SPLIT'));

ALTER TABLE work_shift
  DROP COLUMN IF EXISTS total_wallet_turnover;

COMMIT;
