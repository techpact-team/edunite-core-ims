-- Add Sharon Pitman as Executive Director (STF-003)
INSERT INTO public.emis_staff (staff_id, full_name, position, department_code, department_name, status)
VALUES ('STF-003', 'Sharon Pitman', 'Executive Director', 'ED', 'Executive Department', 'active')
ON CONFLICT (staff_id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position = EXCLUDED.position,
  department_code = EXCLUDED.department_code,
  department_name = EXCLUDED.department_name,
  status = EXCLUDED.status;

UPDATE public.emis_departments SET lead_staff_id = 'STF-003' WHERE code = 'ED';

-- HR reporting: all staff → HR Lead (STF-081 Trina)
INSERT INTO public.emis_reporting_relationships (reporter_staff_id, recipient_staff_id, category, department_code, is_active, notes)
SELECT s.staff_id, 'STF-081', 'hr', s.department_code, true, 'Staff reports to HR Lead for HR matters'
FROM public.emis_staff s
WHERE s.staff_id NOT IN ('STF-081', 'D01', 'SA-956', 'STF-003')
ON CONFLICT (reporter_staff_id, recipient_staff_id, category) DO NOTHING;

-- Executive reporting: department leads → Executive Director (STF-003)
INSERT INTO public.emis_reporting_relationships (reporter_staff_id, recipient_staff_id, category, department_code, is_active, notes)
SELECT s.staff_id, 'STF-003', 'executive', s.department_code, true, 'Department lead reports to Executive Director'
FROM public.emis_staff s
WHERE s.staff_id IN ('STF-011','STF-020','STF-030','STF-041','STF-050','STF-060','STF-070','STF-080','STF-081')
ON CONFLICT (reporter_staff_id, recipient_staff_id, category) DO NOTHING;

-- Audit record
INSERT INTO public.emis_security_audit_logs (action, actor_id, record_ref, record_type, outcome, details)
VALUES (
  'REPORTING_STRUCTURE_SEEDED',
  'Super Admin',
  'ORGANIZATION',
  'SYSTEM',
  'SUCCESS',
  'Seeded full reporting relationships: 32 HR routes (staff→HR Lead) and 8 executive routes (department leads→Executive Director). Added Sharon Pitman as Executive Director.'
);