alter table public.paiflow_deployments add column org_id uuid references public.organisations(id);
create index paiflow_deployments_org_idx on public.paiflow_deployments(org_id,status);
-- Existing deployments with an unambiguous plan history retain that organisation.
update public.paiflow_deployments d set org_id = (
  select p.org_id from public.budget_plans p where p.deployment_id=d.id limit 1
) where (select count(distinct p.org_id) from public.budget_plans p where p.deployment_id=d.id)=1;

create function public.register_scoped_deployment(p_operator uuid, p_org uuid, p_input jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_result jsonb; v_row public.paiflow_deployments;
begin
  if not exists (select 1 from public.profiles where user_id=p_operator and is_operator) then return public._fail('OPERATOR_REQUIRED'); end if;
  perform 1 from public.organisations where id=p_org for update;
  if not found then return public._fail('NOT_FOUND'); end if;
  if exists (select 1 from public.paiflow_deployments where org_id=p_org and template='budget_split' and status='available') then
    return public._fail('AMBIGUOUS_DEPLOYMENT_MATCH');
  end if;
  v_result := public.register_deployment(p_operator,p_input);
  if not (v_result->>'ok')::boolean then return v_result; end if;
  update public.paiflow_deployments set org_id=p_org where id=(p_input->>'deploymentId')::uuid returning * into v_row;
  return jsonb_build_object('ok',true,'value',to_jsonb(v_row));
end $$;
revoke all on function public.register_scoped_deployment(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function public.register_scoped_deployment(uuid,uuid,jsonb) to service_role;
