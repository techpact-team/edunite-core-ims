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

alter table public.emis_invitations enable row level security;
alter table public.emis_security_audit_logs enable row level security;

drop policy if exists emis_invitations_admin_policy on public.emis_invitations;
create policy emis_invitations_admin_policy on public.emis_invitations
  for all to authenticated
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('system_admin', 'platform_admin')
    )
  )
  with check (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('system_admin', 'platform_admin')
    )
  );

drop policy if exists emis_security_audit_admin_policy on public.emis_security_audit_logs;
create policy emis_security_audit_admin_policy on public.emis_security_audit_logs
  for all to authenticated
  using (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('system_admin', 'platform_admin')
    )
  )
  with check (
    exists (
      select 1 from public.user_roles ur
      where ur.user_id = auth.uid()
        and ur.role in ('system_admin', 'platform_admin')
    )
  );

revoke all on public.emis_invitations from anon, public;
revoke all on public.emis_security_audit_logs from anon, public;
grant select, insert, update, delete on public.emis_invitations to authenticated;
grant select, insert on public.emis_security_audit_logs to authenticated;

-- Restrictive AAL2 policy on both tables (consistent with other EMIS tables)
do $$ declare t text; begin
  foreach t in array array['emis_invitations','emis_security_audit_logs'] loop
    execute format('drop policy if exists %I on public.%I', 'emis_require_aal2_'||t, t);
    execute format('create policy %I on public.%I as restrictive for all to authenticated using ((select auth.jwt()->>''aal'') = ''aal2'') with check ((select auth.jwt()->>''aal'') = ''aal2'')', 'emis_require_aal2_'||t, t);
  end loop;
end $$;