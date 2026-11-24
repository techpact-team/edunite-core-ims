-- Drop the old strict check constraint on record_type
ALTER TABLE public.emis_attendance_records
  DROP CONSTRAINT IF EXISTS emis_attendance_records_record_type_check;

-- Add updated check constraint that supports daily_signin alongside present, remote, field, and absence_recorded
ALTER TABLE public.emis_attendance_records
  ADD CONSTRAINT emis_attendance_records_record_type_check
  CHECK (record_type IN ('present', 'remote', 'field', 'absence_recorded', 'daily_signin', 'attendance'));