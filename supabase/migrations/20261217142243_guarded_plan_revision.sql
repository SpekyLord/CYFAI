create function public.create_plan_version_checked(p_actor uuid, p_org uuid, p_plan uuid, p_input jsonb, p_expected uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_current uuid;
begin
  if not exists(select 1 from public.org_memberships where user_id=p_actor and org_id=p_org and role='owner') then
    return public._fail('FORBIDDEN');
  end if;
  select current_version_id into v_current from public.budget_plans where id=p_plan and org_id=p_org for update;
  if not found then return public._fail('NOT_FOUND'); end if;
  if v_current is distinct from p_expected then return public._fail('STALE_VERSION'); end if;
  return public.create_plan_version(p_actor,p_org,p_plan,p_input);
end $$;
revoke all on function public.create_plan_version_checked(uuid,uuid,uuid,jsonb,uuid) from public, anon, authenticated;
grant execute on function public.create_plan_version_checked(uuid,uuid,uuid,jsonb,uuid) to service_role;
