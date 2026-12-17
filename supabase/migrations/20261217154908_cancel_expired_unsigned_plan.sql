alter table public.budget_plans drop constraint budget_plans_state_check;
alter table public.budget_plans add constraint budget_plans_state_check check (state in (
  'draft','pending_approval','approved','payment_pending','payment_confirmed','distribution_verified','rejected','superseded','mismatch','operator_review','cancelled'
));

-- Called only after the server checks Testnet expiry and absence of the original hash.
create function public.cancel_expired_unsigned_plan(p_operator uuid, p_attempt uuid, p_hash text, p_ledger_closed_at timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.payment_attempts; p public.budget_plans; r public.deployment_reservations;
begin
  if not exists(select 1 from public.profiles where user_id=p_operator and is_operator) then return public._fail('OPERATOR_REQUIRED'); end if;
  a := public._lock_attempt(p_attempt);
  if a.id is null then return public._fail('NOT_FOUND'); end if;
  if a.network <> 'testnet' or a.signed_xdr is not null or a.signed_body_hash is not null
    or a.state not in ('prepared','signing','expired_unsigned') or a.original_tx_hash is distinct from p_hash
    or a.expires_at is null or now() <= a.expires_at or p_ledger_closed_at is null or p_ledger_closed_at <= a.expires_at
    or exists(select 1 from public.payment_attempts where budget_plan_id=a.budget_plan_id and id<>a.id)
  then return public._fail('STATE_CONFLICT'); end if;
  select * into p from public.budget_plans where id=a.budget_plan_id for update;
  if p.state not in ('payment_pending','operator_review') then return public._fail('STATE_CONFLICT'); end if;
  select * into r from public.deployment_reservations where budget_plan_id=p.id and deployment_id=p.deployment_id and active for update;
  if not found then return public._fail('STATE_CONFLICT'); end if;

  update public.payment_attempts set state='reconciled', resolution='not_broadcast_ledger_proven' where id=a.id;
  perform public._set_plan_state(p.id, array['payment_pending','operator_review'], 'cancelled', p_operator, 'Expired unsigned payment absent from Stellar and Paiflow');
  update public.deployment_reservations set active=false, closed_at=now() where id=r.id;
  update public.paiflow_deployments set status='available' where id=p.deployment_id and status='reserved';
  update public.operator_reviews set resolved_at=now(), resolved_by=p_operator, outcome='not_broadcast_ledger_proven',
    justification='Expired unsigned transaction absent from Stellar and Paiflow',
    evidence=jsonb_build_object('originalTxHash',p_hash,'ledgerClosedAt',p_ledger_closed_at)
    where scope='payment_attempt' and ref_id=a.id and resolved_at is null;
  perform public.append_evidence('operator_review',jsonb_build_object('orgId',p.org_id,'planId',p.id),p_operator,
    jsonb_build_object('action','cancel_expired_unsigned','originalTxHash',p_hash,'ledgerClosedAt',p_ledger_closed_at),
    'Expired unsigned plan cancelled; deployment released without a payment');
  return jsonb_build_object('ok',true,'value',jsonb_build_object('planId',p.id,'state','cancelled'));
end $$;
revoke all on function public.cancel_expired_unsigned_plan(uuid,uuid,text,timestamptz) from public,anon,authenticated;
grant execute on function public.cancel_expired_unsigned_plan(uuid,uuid,text,timestamptz) to service_role;
