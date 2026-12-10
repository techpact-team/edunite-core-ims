-- Re-add Mary Matchaya (STF-012) and assign her to the Executive Assistant
-- dashboard. The staff record's dashboard_key drives role-based routing:
-- `personal_assistant` resolves to the Executive Assistant (pa-*) workspace.
INSERT INTO public.emis_staff
  (staff_id, full_name, position, department_code, department_name,
   dashboard_key, dashboard_name, status)
VALUES
  ('STF-012', 'Mary Matchaya', 'Executive Assistant', 'ADM', 'Admin',
   'personal_assistant', 'Executive Assistant Dashboard', 'active')
ON CONFLICT (staff_id) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  position = EXCLUDED.position,
  department_code = EXCLUDED.department_code,
  department_name = EXCLUDED.department_name,
  dashboard_key = EXCLUDED.dashboard_key,
  dashboard_name = EXCLUDED.dashboard_name,
  status = EXCLUDED.status;

-- Record the personal_assistant role assignment for the directory.
INSERT INTO public.emis_staff_role_assignments
  (staff_id, role_code, role_label, scope_type, scope_id)
VALUES
  ('STF-012', 'personal_assistant', 'Executive Assistant', 'organization', '')
ON CONFLICT (staff_id, role_code, scope_type, scope_id) DO NOTHING;