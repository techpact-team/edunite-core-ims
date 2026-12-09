-- Seed operational reporting relationships (Staff → Team/Department Lead).
-- The existing emis_reporting_relationships table only had 'executive' and 'hr'
-- categories, so the operational Staff → Team Lead route used by task reporting
-- (emis_reporting_workspace, category = 'operational') was empty. This wires the
-- real chain from actual staff identities and configured department leads.

WITH ed AS (
  -- Resolve the Executive Director staff_id from the existing executive relationships.
  SELECT recipient_staff_id AS ed_staff_id
  FROM emis_reporting_relationships
  WHERE category = 'execative' OR category = 'executive'
  GROUP BY recipient_staff_id
  ORDER BY count(*) DESC
  LIMIT 1
)
INSERT INTO emis_reporting_relationships (
  id, reporter_staff_id, recipient_staff_id, category, department_code, is_active, notes, created_at, updated_at
)
SELECT
  gen_random_uuid(),
  s.staff_id,
  COALESCE(d.lead_staff_id, ed.ed_staff_id),
  'operational',
  s.department_code,
  true,
  CASE
    WHEN d.lead_staff_id IS NOT NULL
      THEN 'Operational reporting to configured department lead'
    ELSE 'Operational reporting to Executive Director (no department lead configured)'
  END,
  now(),
  now()
FROM emis_staff s
JOIN emis_departments d ON d.code = s.department_code
CROSS JOIN ed
WHERE s.status = 'active'
  AND COALESCE(d.lead_staff_id, ed.ed_staff_id) IS NOT NULL
  AND COALESCE(d.lead_staff_id, ed.ed_staff_id) <> s.staff_id
  AND NOT EXISTS (
    SELECT 1
    FROM emis_reporting_relationships r
    WHERE r.reporter_staff_id = s.staff_id
      AND r.recipient_staff_id = COALESCE(d.lead_staff_id, ed.ed_staff_id)
      AND r.category = 'operational'
  );

-- Ensure the configured department leads themselves have an operational route
-- to the Executive Director where one is not already present (Team Lead → ED
-- for single-lead departments). This is largely covered by the existing
-- 'executive' category, so only fill operational gaps for leads that are not
-- the ED.
WITH ed AS (
  SELECT recipient_staff_id AS ed_staff_id
  FROM emis_reporting_relationships
  WHERE category = 'executive'
  GROUP BY recipient_staff_id
  ORDER BY count(*) DESC
  LIMIT 1
)
INSERT INTO emis_reporting_relationships (
  id, reporter_staff_id, recipient_staff_id, category, department_code, is_active, notes, created_at, updated_at
)
SELECT
  gen_random_uuid(),
  d.lead_staff_id,
  ed.ed_staff_id,
  'operational',
  d.code,
  true,
  'Department lead operational reporting to Executive Director',
  now(),
  now()
FROM emis_departments d
CROSS JOIN ed
WHERE d.lead_staff_id IS NOT NULL
  AND d.lead_staff_id <> ed.ed_staff_id
  AND NOT EXISTS (
    SELECT 1
    FROM emis_reporting_relationships r
    WHERE r.reporter_staff_id = d.lead_staff_id
      AND r.recipient_staff_id = ed.ed_staff_id
      AND r.category = 'operational'
  );