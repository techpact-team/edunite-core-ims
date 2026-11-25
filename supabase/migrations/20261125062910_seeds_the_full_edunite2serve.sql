-- ============================================================
-- EMIS Organisational Structure Seed
-- Restores the full 8-department / 33-staff directory per the
-- official Edunite2Serve staff document. Existing accounts
-- (Super Admins, HR Lead, Executive Director, Staff Member)
-- are preserved; only missing departments and staff are added.
-- ============================================================

-- 1. Departments (insert missing ones, preserve existing 6)
INSERT INTO public.emis_departments (code, name, description, status)
VALUES
  ('ADM', 'Admin', 'Administrative operations and executive assistance', 'active'),
  ('ENT', 'Edunite2Serve Enterprise', 'Enterprise, Afripads and commercial activities', 'active'),
  ('FARM', 'FARM STEW', 'FARM STEW capacity building and regional coordination', 'active'),
  ('EDU', 'Edunite', 'Enrollment, recruitment, ICT and marketing', 'active'),
  ('GH', 'Give-Hope', 'Give-Hope programme activities', 'active')
ON CONFLICT (code) DO NOTHING;

-- 2. Staff directory (33 total). Existing 5 preserved; 28 added.
--    Staff IDs use a stable STF-NNN scheme independent of dashboard.
INSERT INTO public.emis_staff (staff_id, full_name, position, department_code, department_name, status)
VALUES
  -- ADMIN
  ('STF-010', 'Kumvana Kankuzi', 'Executive Assistant', 'ADM', 'Admin', 'active'),
  ('STF-011', 'Trina Mphulla', 'Operations Lead', 'ADM', 'Admin', 'active'),
  ('STF-012', 'Mary Matchaya', 'FS Executive Assistant', 'ADM', 'Admin', 'active'),
  -- FINANCE
  ('STF-020', 'Yankho Chimala', 'Finance Lead', 'FD', 'Finance Department', 'active'),
  ('STF-021', 'Alex Kamwendo', 'Finance Assistance', 'FD', 'Finance Department', 'active'),
  ('STF-022', 'Sharon Chirwa', 'Volunteer', 'FD', 'Finance Department', 'active'),
  -- EDUNITE2SERVE ENTERPRISE
  ('STF-030', 'Zinenani Chirwa', 'Enterprise Lead', 'ENT', 'Edunite2Serve Enterprise', 'active'),
  ('STF-031', 'Wezie Basikolo', 'Assistance Enterprise Lead', 'ENT', 'Edunite2Serve Enterprise', 'active'),
  ('STF-032', 'Arnold Banda', 'Afripads Lead', 'ENT', 'Edunite2Serve Enterprise', 'active'),
  ('STF-033', 'Chrissy Gondwe', 'Administrative Assistant Afripads', 'ENT', 'Edunite2Serve Enterprise', 'active'),
  -- FARM STEW
  ('STF-040', 'Grey Sagawa', 'FARM STEW Capacity Building Technical Assistant', 'FARM', 'FARM STEW', 'active'),
  ('STF-041', 'Bertha Malonda', 'FS National Coordinator', 'FARM', 'FARM STEW', 'active'),
  ('STF-042', 'Peter Kaniye', 'FS Central Regional Coordinator', 'FARM', 'FARM STEW', 'active'),
  ('STF-043', 'Dr. Mwale', 'FS Northern Regional Coordinator', 'FARM', 'FARM STEW', 'active'),
  ('STF-044', 'Emmanuel Mkombezi', 'Podcast Developer & Growth Marketer', 'FARM', 'FARM STEW', 'active'),
  ('STF-045', 'Honest Misiri', 'Tier 3 Lead', 'FARM', 'FARM STEW', 'active'),
  ('STF-046', 'Cecilia Mkochi', 'Tier 3 Technical Assistant', 'FARM', 'FARM STEW', 'active'),
  -- MEAL
  ('STF-050', 'Harry Soko', 'MEAL Lead', 'MDPT', 'MEAL Department', 'active'),
  ('STF-051', 'Chikondi Mlauzi', 'MEAL Assistance', 'MDPT', 'MEAL Department', 'active'),
  ('STF-052', 'Norah Manyowa', 'MEAL Assistance', 'MDPT', 'MEAL Department', 'active'),
  -- VLC
  ('STF-060', 'Joyce Dzinjalamala', 'VLC Lead', 'VLCD', 'VLC Department', 'active'),
  ('STF-061', 'Tonneck Makhongo', 'Technical & Analytical Lead', 'VLCD', 'VLC Department', 'active'),
  ('STF-062', 'Benson Mwazembe', 'Assistant Technical & Analytical Lead', 'VLCD', 'VLC Department', 'active'),
  ('STF-063', 'George Kabula', 'Assistant Technical & Analytical Lead', 'VLCD', 'VLC Department', 'active'),
  ('STF-064', 'Jane Meja', 'Learner & Engagement Lead', 'VLCD', 'VLC Department', 'active'),
  ('STF-065', 'Moses Supuni', 'Assistant Learner & Engagement Lead', 'VLCD', 'VLC Department', 'active'),
  ('STF-066', 'Bridget Chibambo', 'Enrollment & Recruitment Assistant', 'VLCD', 'VLC Department', 'active'),
  ('STF-067', 'Aubrey Misolo', 'Translation & Localization Lead', 'VLCD', 'VLC Department', 'active'),
  -- EDUNITE
  ('STF-070', 'John Chepe', 'Enrollment & Recruitment Lead – ICT & Marketing Lead', 'EDU', 'Edunite', 'active'),
  ('STF-071', 'Lusungu Mhango', 'Assistant ICT & Marketing Lead', 'EDU', 'Edunite', 'active'),
  ('STF-072', 'Anton Salijen', 'Graphic Designer', 'EDU', 'Edunite', 'active'),
  -- GIVE-HOPE
  ('STF-080', 'Moses Chikopa', 'Give-Hope Lead', 'GH', 'Give-Hope', 'active')
ON CONFLICT (staff_id) DO NOTHING;

-- 3. Assign department leads where confirmed by the directory.
UPDATE public.emis_departments SET lead_staff_id = 'STF-011' WHERE code = 'ADM';
UPDATE public.emis_departments SET lead_staff_id = 'STF-020' WHERE code = 'FD';
UPDATE public.emis_departments SET lead_staff_id = 'STF-030' WHERE code = 'ENT';
UPDATE public.emis_departments SET lead_staff_id = 'STF-041' WHERE code = 'FARM';
UPDATE public.emis_departments SET lead_staff_id = 'STF-050' WHERE code = 'MDPT';
UPDATE public.emis_departments SET lead_staff_id = 'STF-060' WHERE code = 'VLCD';
UPDATE public.emis_departments SET lead_staff_id = 'STF-070' WHERE code = 'EDU';
UPDATE public.emis_departments SET lead_staff_id = 'STF-080' WHERE code = 'GH';

-- 4. Audit record
INSERT INTO public.emis_security_audit_logs (action, actor_id, record_ref, record_type, outcome, details)
VALUES (
  'ORGANISATIONAL_STRUCTURE_SEEDED',
  'Super Admin',
  'ORGANIZATION',
  'SYSTEM',
  'SUCCESS',
  'Seeded the full Edunite2Serve organisational directory: 8 departments and 33 staff members per the official staff structure document.'
);