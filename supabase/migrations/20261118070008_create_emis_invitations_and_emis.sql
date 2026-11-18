-- Helper: is the calling authenticated user a system admin?
create or replace function public.emis_is_system_admin()
returns boolean language sql stable security definer
set search_path = public, auth, pg_temp
as $$
  select
    exists (
      select 1
      from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid()
        and b.is_active
        and r.role_code = 'system_admin'
    )
    or exists (
      select 1 from auth.users u
      where u.id = auth.uid()
        and (
          u.raw_user_meta_data->>'role' = 'system_admin'
          or u.raw_app_meta_data->>'role' = 'system_admin'
        )
    );
$$;

-- 1. Invitations table
create table if not exists public.emis_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  staff_id text references public.emis_staff(staff_id) on delete set null,
  role text not null,
  department_id text,
  token text not null,
  delivery_status text not null default 'pending' check (delivery_status in ('pending', 'delivered', 'failed')),
  activation_status text not null default 'pending' check (activation_status in ('pending', 'accepted', 'expired', 'revoked')),
  delivery_error text,
  invited_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_emis_invitations_email on public.emis_invitations(email);
create index if not exists idx_emis_invitations_staff on public.emis_invitations(staff_id);
create index if not exists idx_emis_invitations_status on public.emis_invitations(activation_status, delivery_status);

-- 2. Dedicated Security Audit Logs
create table if not exists public.emis_security_audit_logs (
  id uuid primary key default gen_random_uuid(),
  action text not null,
  actor_id text not null,
  record_ref text not null,
  record_type text not null,
  outcome text not null default 'SUCCESS' check (outcome in ('SUCCESS', 'DENIED', 'FAILED')),
  details text not null,
  metadata jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_emis_audit_created on public.emis_security_audit_logs(created_at desc);
create index if not exists idx_emis_audit_action on public.emis_security_audit_logs(action);
create index if not exists idx_emis_audit_actor on public.emis_security_audit_logs(actor_id);

-- 3. Enable RLS
alter table public.emis_invitations enable row level security;
alter table public.emis_security_audit_logs enable row level security;

-- 4. Admin-only policies via the EMIS helper
drop policy if exists emis_invitations_admin_policy on public.emis_invitations;
create policy emis_invitations_admin_policy on public.emis_invitations
  for all to authenticated
  using (public.emis_is_system_admin())
  with check (public.emis_is_system_admin());

drop policy if exists emis_security_audit_admin_policy on public.emis_security_audit_logs;
create policy emis_security_audit_admin_policy on public.emis_security_audit_logs
  for all to authenticated
  using (public.emis_is_system_admin())
  with check (public.emis_is_system_admin());

-- AAL2 restrictive policies (consistent with other EMIS tables)
drop policy if exists emis_require_aal2_emis_invitations on public.emis_invitations;
create policy emis_require_aal2_emis_invitations on public.emis_invitations as restrictive
  for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2')
  with check ((select auth.jwt()->>'aal') = 'aal2');

drop policy if exists emis_require_aal2_emis_security_audit_logs on public.emis_security_audit_logs;
create policy emis_require_aal2_emis_security_audit_logs on public.emis_security_audit_logs as restrictive
  for all to authenticated
  using ((select auth.jwt()->>'aal') = 'aal2')
  with check ((select auth.jwt()->>'aal') = 'aal2');

-- 5. Grants
grant select, insert, update, delete on public.emis_invitations to authenticated;
grant select, insert on public.emis_security_audit_logs to authenticated;
revoke all on public.emis_invitations from anon;
revoke all on public.emis_security_audit_logs from anon;

-- 6. Lock down the helper function
revoke all on function public.emis_is_system_admin() from public, anon;
grant execute on function public.emis_is_system_admin() to authenticated;