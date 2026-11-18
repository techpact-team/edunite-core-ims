-- EMIS secure foundation. Contains the approved staff directory only; it does
-- not create authentication accounts, credentials, approvals, or sample work.

create table if not exists public.emis_staff (
  staff_id text primary key check (staff_id ~ '^D(0[1-9]|[12][0-9]|3[0-3])$'),
  full_name text not null,
  position text not null,
  department_code text not null check (department_code in ('ADMIN','FINANCE','ENTERPRISE','FARM_STEW','MEAL','VLC','EDUNITE','GIVE_HOPE')),
  department_name text not null,
  dashboard_key text not null unique,
  dashboard_name text not null,
  region text,
  email text,
  phone text,
  created_at timestamptz not null default now()
);

-- Role assignment is an explicit record, separate from the job title and the
-- independent permission grants below.
create table if not exists public.emis_staff_role_assignments (
  assignment_id uuid primary key default gen_random_uuid(),
  staff_id text not null references public.emis_staff(staff_id),
  role_code text not null,
  role_label text not null,
  scope_type text not null check (scope_type in ('self','department','region','organization')),
  scope_id text not null default '',
  assigned_at timestamptz not null default now(),
  unique (staff_id, role_code, scope_type, scope_id)
);

create table if not exists public.emis_staff_auth_bindings (
  staff_id text primary key references public.emis_staff(staff_id),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  is_active boolean not null default true,
  bound_at timestamptz not null default now(),
  bound_by uuid references auth.users(id)
);

create table if not exists public.emis_access_grants (
  grant_id uuid primary key default gen_random_uuid(),
  staff_id text not null references public.emis_staff(staff_id),
  permission text not null,
  scope_type text not null check (scope_type in ('self','department','region','category','organization')),
  scope_id text not null default '',
  granted_by uuid references auth.users(id),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (staff_id, permission, scope_type, scope_id)
);

-- Grants so the database tables are usable by the service role and authenticated users.
grant all on public.emis_staff to service_role;
grant select on public.emis_staff to authenticated;
grant all on public.emis_staff_role_assignments to service_role;
grant select on public.emis_staff_role_assignments to authenticated;
grant all on public.emis_staff_auth_bindings to service_role;
grant all on public.emis_access_grants to service_role;
grant select on public.emis_access_grants to authenticated;

alter table public.emis_staff enable row level security;
alter table public.emis_staff_role_assignments enable row level security;
alter table public.emis_staff_auth_bindings enable row level security;
alter table public.emis_access_grants enable row level security;

-- Staff can read their own staff row; service role bypasses RLS.
create policy "Staff read own row" on public.emis_staff
  for select to authenticated using (staff_id in (
    select b.staff_id from public.emis_staff_auth_bindings b where b.auth_user_id = auth.uid() and b.is_active
  ));
create policy "Staff read own role assignments" on public.emis_staff_role_assignments
  for select to authenticated using (staff_id in (
    select b.staff_id from public.emis_staff_auth_bindings b where b.auth_user_id = auth.uid() and b.is_active
  ));
create policy "Staff read own access grants" on public.emis_access_grants
  for select to authenticated using (staff_id in (
    select b.staff_id from public.emis_staff_auth_bindings b where b.auth_user_id = auth.uid() and b.is_active
  ));
create policy "Staff read own auth binding" on public.emis_staff_auth_bindings
  for select to authenticated using (auth_user_id = auth.uid());

insert into public.emis_staff (staff_id,full_name,position,department_code,department_name,dashboard_key,dashboard_name,region) values
('D01','Kumvana Kankuzi','Executive Assistant','ADMIN','Admin','executive_support','Executive Support',null),
('D02','Trina Mphulla','Operations Lead','ADMIN','Admin','operations_overview','Operations Overview',null),
('D03','Mary Matchaya','FS Executive Assistant','ADMIN','Admin','farm_stew_executive_support','FARM STEW Executive Support',null),
('D04','Yankho Chimala','Finance Lead','FINANCE','Finance','finance_overview_review','Finance Overview and Review',null),
('D05','Alex Kamwendo','Finance Assistance','FINANCE','Finance','finance_processing','Finance Processing',null),
('D06','Sharon Chirwa','Volunteer','FINANCE','Finance','finance_support','Finance Support',null),
('D07','Zinenani Chirwa','Enterprise Lead','ENTERPRISE','Edunite2serve Enterprise','enterprise_overview','Enterprise Overview',null),
('D08','Wezie Basikolo','Assistance Enterprise Lead','ENTERPRISE','Edunite2serve Enterprise','enterprise_coordination','Enterprise Coordination',null),
('D09','Arnold Banda','Afripads Lead','ENTERPRISE','Edunite2serve Enterprise','afripads_operations','Afripads Operations',null),
('D10','Chrissy Gondwe','Administrative Assistant Afripads','ENTERPRISE','Edunite2serve Enterprise','afripads_administration','Afripads Administration',null),
('D11','Bertha Malonda','FS National Coordinator','FARM_STEW','FARM STEW','farm_stew_national_overview','FARM STEW National Overview',null),
('D12','Peter Kaniye','FS Central Regional Coordinator','FARM_STEW','FARM STEW','central_region_operations','Central Region Operations','Central'),
('D13','Dr. Mwale','FS Northern Regional Coordinator','FARM_STEW','FARM STEW','northern_region_operations','Northern Region Operations','Northern'),
('D14','Grey Sagawa','FARM STEW Capacity Building Technical Assistant','FARM_STEW','FARM STEW','capacity_building_work','Capacity Building Work',null),
('D15','Mollen Sinthani','MEAL & Data System Specialist','FARM_STEW','FARM STEW','farm_stew_data_reporting','FARM STEW Data and Reporting',null),
('D16','Honest Misiri','Tier 3 Lead','FARM_STEW','FARM STEW','tier_3_overview','Tier 3 Overview',null),
('D17','Cecilia Mkochi','Tier 3 Technical Assistant','FARM_STEW','FARM STEW','tier_3_technical_work','Tier 3 Technical Work',null),
('D18','Emmanuel Mkombezi','Podcast Developer & Growth Marketer','FARM_STEW','FARM STEW','podcast_growth_work','Podcast and Growth Work',null),
('D19','Harry Soko','MEAL Lead','MEAL','MEAL','organizational_results_learning','Organizational Results and Learning',null),
('D20','Chikondi Mlauzi','MEAL Assistance','MEAL','MEAL','meal_assigned_work_chikondi','MEAL Assigned Work',null),
('D21','Norah Manyowa','MEAL Assistance','MEAL','MEAL','meal_assigned_work_norah','MEAL Assigned Work',null),
('D22','Joyce Dzinjalamala','VLC Lead','VLC','VLC','vlc_overview','VLC Overview',null),
('D23','Tonneck Makhongo','Technical & Analytical Lead','VLC','VLC','vlc_technical_analytical_overview','VLC Technical and Analytical Overview',null),
('D24','Benson Mwazembe','Assistant Technical & Analytical Lead','VLC','VLC','vlc_technical_analytical_benson','VLC Technical and Analytical Work',null),
('D25','George Kabula','Assistant Technical & Analytical Lead','VLC','VLC','vlc_technical_analytical_george','VLC Technical and Analytical Work',null),
('D26','Jane Meja','Learner & Engagement Lead','VLC','VLC','learner_engagement_overview','Learner Engagement Overview',null),
('D27','Moses Supuni','Assistant Learner & Engagement Lead','VLC','VLC','learner_engagement_work','Learner Engagement Work',null),
('D28','Bridget Chibambo','Enrollment & Recruitment Assistant','VLC','VLC','recruitment_enrollment_work','Recruitment and Enrollment Work',null),
('D29','Aubrey Misolo','Translation & Localization Lead','VLC','VLC','translation_localization_work','Translation and Localization Work',null),
('D30','John Chepe','Enrollment & Recruitment Lead - ICT & Marketing Lead','EDUNITE','EDUNITE','recruitment_ict_marketing_overview','Recruitment, ICT and Marketing Overview',null),
('D31','Lusungu Mhango','Assistant ICT & Marketing Lead','EDUNITE','EDUNITE','ict_marketing_work','ICT and Marketing Work',null),
('D32','Anton Salijen','Graphic Designer','EDUNITE','EDUNITE','design_work','Design Work',null),
('D33','Moses Chikopa','Give-Hope Lead','GIVE_HOPE','GIVE-HOPE','give_hope_operations','Give-Hope Operations',null)
on conflict (staff_id) do nothing;

insert into public.emis_staff_role_assignments (staff_id,role_code,role_label,scope_type,scope_id)
select staff_id, dashboard_key, dashboard_name,
  case when region is not null then 'region' else 'department' end,
  coalesce(region, department_code)
from public.emis_staff
on conflict do nothing;

-- Dashboard, personal profile, and self-work grants only. These do not imply
-- HR, financial, enrollment, leave, or publication approval authority.
insert into public.emis_access_grants (staff_id,permission,scope_type,scope_id)
select s.staff_id, g.permission, 'self', s.staff_id
from public.emis_staff s
cross join (values
  ('dashboard.view'),('profile.read'),('work.read'),('work.create'),('work.update'),
  ('notification.read'),('leave.submit'),('finance.request.submit')
) as g(permission)
on conflict do nothing;

-- Only roles whose listed duties explicitly coordinate team work receive
-- department or regional task visibility/assignment. This is not an approval grant.
insert into public.emis_access_grants (staff_id,permission,scope_type,scope_id) values
('D02','staff.directory.read','organization',''),('D02','work.read','organization',''),('D02','work.assign','organization',''),
('D03','work.read','category','FARM_STEW'),
('D04','staff.directory.read','department','FINANCE'),('D04','work.read','department','FINANCE'),('D04','work.review','department','FINANCE'),
('D04','finance.read','department','FINANCE'),('D04','financial.review','department','FINANCE'),
('D05','work.read','category','FINANCE'),('D05','finance.read','department','FINANCE'),('D05','financial.process','department','FINANCE'),
('D07','staff.directory.read','department','ENTERPRISE'),('D07','work.read','department','ENTERPRISE'),('D07','work.assign','department','ENTERPRISE'),
('D07','enterprise.read','department','ENTERPRISE'),('D07','enterprise.request.create','department','ENTERPRISE'),('D07','enterprise.fulfilment.update','department','ENTERPRISE'),('D07','enterprise.assign','department','ENTERPRISE'),
('D08','enterprise.request.create','department','ENTERPRISE'),
('D09','enterprise.request.create','department','ENTERPRISE'),
('D10','enterprise.request.create','department','ENTERPRISE'),('D10','enterprise.delivery.acknowledge','department','ENTERPRISE'),
('D14','programme.create','department','FARM_STEW'),
('D11','staff.directory.read','department','FARM_STEW'),('D11','work.read','department','FARM_STEW'),('D11','work.assign','department','FARM_STEW'),('D11','work.review','department','FARM_STEW'),
('D11','programme.read','department','FARM_STEW'),
('D12','work.read','region','Central'),('D12','work.assign','region','Central'),('D12','staff.directory.read','region','Central'),('D12','staff.directory.read','department','FARM_STEW'),
('D12','programme.create','region','Central'),('D12','programme.read','region','Central'),
('D13','work.read','region','Northern'),('D13','work.assign','region','Northern'),('D13','staff.directory.read','region','Northern'),('D13','staff.directory.read','department','FARM_STEW'),
('D13','programme.create','region','Northern'),('D13','programme.read','region','Northern'),
('D15','work.read','category','FARM_STEW'),('D15','meal.check','department','FARM_STEW'),('D15','programme.read','department','FARM_STEW'),
('D16','work.read','category','TIER_3'),('D16','work.assign','category','TIER_3'),('D16','staff.directory.read','department','FARM_STEW'),
('D18','work.read','category','CONTENT'),('D18','work.assign','category','CONTENT'),
('D18','work.read','category','DESIGN'),('D18','work.read','category','LOCALIZATION'),
('D18','content.create','department','FARM_STEW'),('D18','content.assign','organization',''),('D18','staff.directory.read','organization',''),('D18','content.read','organization',''),
('D18','work.review','category','DESIGN'),('D18','work.review','category','LOCALIZATION'),
('D19','work.read','department','MEAL'),('D19','work.review','department','MEAL'),
('D19','meal.read','organization',''),('D19','meal.assign','organization',''),('D19','meal.review','organization',''),('D19','programme.read','organization',''),('D19','staff.directory.read','department','MEAL'),
('D22','staff.directory.read','department','VLC'),('D22','work.read','department','VLC'),('D22','work.assign','department','VLC'),('D22','work.review','department','VLC'),
('D22','engagement.read','department','VLC'),('D22','learner.read','department','VLC'),('D23','staff.directory.read','department','VLC'),('D26','staff.directory.read','department','VLC'),
('D23','work.read','category','TECHNICAL'),('D23','work.assign','category','TECHNICAL'),('D23','work.review','category','TECHNICAL'),
('D26','work.read','category','LEARNER_ENGAGEMENT'),('D26','work.assign','category','LEARNER_ENGAGEMENT'),('D26','work.review','category','LEARNER_ENGAGEMENT'),
('D26','engagement.read','department','VLC'),('D26','engagement.create','department','VLC'),('D26','engagement.assign','department','VLC'),('D26','learner.read','department','VLC'),
('D27','technical.referral.create','department','VLC'),
('D23','technical.read','department','VLC'),('D23','technical.update','department','VLC'),('D23','technical.assign','department','VLC'),
('D28','work.read','category','RECRUITMENT'),('D28','work.create','category','RECRUITMENT'),('D28','recruitment.create','self','D28'),
('D29','work.read','category','LOCALIZATION'),('D29','work.review','category','LOCALIZATION'),
('D30','work.read','category','RECRUITMENT'),('D30','work.assign','category','RECRUITMENT'),
('D32','work.read','category','DESIGN'),
('D33','work.read','department','GIVE_HOPE'),('D33','work.assign','department','GIVE_HOPE'),('D33','programme.create','department','GIVE_HOPE'),('D33','programme.read','department','GIVE_HOPE')
on conflict do nothing;