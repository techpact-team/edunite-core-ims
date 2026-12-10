-- 1. Widen the activation_status CHECK constraint to include 'active'
alter table public.emis_invitations
  drop constraint if exists emis_invitations_activation_status_check;

alter table public.emis_invitations
  add constraint emis_invitations_activation_status_check
  check (activation_status in ('pending', 'active', 'accepted', 'expired', 'revoked'));

-- 2. Migrate any previously accepted invitations to the new "active" value
update public.emis_invitations
  set activation_status = 'active'
  where activation_status = 'accepted';

-- 3. Recreate accept_my_invitation() so account activation marks the row "active"
create or replace function public.accept_my_invitation()
returns jsonb language plpgsql security definer set search_path=public,auth,pg_temp
as $$
declare
  v_uid    uuid := auth.uid();
  v_email  text;
  v_staff  text;
  v_count  int := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_uid;

  if v_email is null then
    return jsonb_build_object('ok', true, 'activated', 0);
  end if;

  -- Mark matching pending invitations as active (account has been activated)
  update public.emis_invitations
  set activation_status = 'active',
      accepted_at = coalesce(accepted_at, now()),
      updated_at = now()
  where email = v_email
    and activation_status = 'pending'
    and expires_at > now();
  get diagnostics v_count = row_count;

  -- Resolve the staff_id from the binding (if any) and activate it
  select b.staff_id into v_staff
  from public.emis_staff_auth_bindings b
  where b.auth_user_id = v_uid
  limit 1;

  if v_staff is not null then
    update public.emis_staff_auth_bindings
    set is_active = true,
        bound_at = coalesce(bound_at, now())
    where auth_user_id = v_uid;
  end if;

  return jsonb_build_object('ok', true, 'activated', v_count, 'staff_id', v_staff);
end $$;

revoke all on function public.accept_my_invitation() from public, anon;
grant execute on function public.accept_my_invitation() to authenticated;
grant all on function public.accept_my_invitation() to service_role;