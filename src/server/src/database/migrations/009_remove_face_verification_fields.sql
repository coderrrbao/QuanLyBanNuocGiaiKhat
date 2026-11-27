ALTER TABLE shift_attendance_log
  DROP COLUMN IF EXISTS verified_status,
  DROP COLUMN IF EXISTS confidence_score,
  DROP COLUMN IF EXISTS liveness_passed,
  DROP COLUMN IF EXISTS snapshot_image_url;
