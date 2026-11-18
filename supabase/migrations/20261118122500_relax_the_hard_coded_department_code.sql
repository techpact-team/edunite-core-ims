-- Relax the hard-coded department code check on emis_staff so new departments work
alter table public.emis_staff drop constraint if exists emis_staff_department_code_check;
alter table public.emis_work_items drop constraint if exists emis_work_items_department_code_check;

-- Ensure the departments table allows admin writes via the EMIS role assignment tables
drop policy if exists emis_departments_admin_all on public.emis_departments;
create policy emis_departments_admin_all on public.emis_departments for all to authenticated
  using (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  )
  with check (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  );

-- Allow Super Admin to manage staff records via the EMIS role tables
drop policy if exists emis_staff_admin_insert on public.emis_staff;
create policy emis_staff_admin_insert on public.emis_staff for insert to authenticated
  with check (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  );

drop policy if exists emis_staff_admin_update on public.emis_staff;
create policy emis_staff_admin_update on public.emis_staff for update to authenticated
  using (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  )
  with check (
    exists (
      select 1 from public.emis_staff_auth_bindings b
      join public.emis_staff_role_assignments r on r.staff_id = b.staff_id
      where b.auth_user_id = auth.uid() and b.is_active
        and (r.role_code = 'system_admin' or r.role_code = 'super_admin')
    )
  );

grant insert, update on public.emis_staff to authenticated;
grant insert, update, delete on public.emis_departments to authenticated;