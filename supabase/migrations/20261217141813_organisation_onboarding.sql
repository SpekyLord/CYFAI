create table public.organisation_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organisations(id),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  role text not null check (role in ('approver','member')),
  created_by uuid not null references public.profiles(user_id),
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references public.profiles(user_id),
  accepted_at timestamptz
);
alter table public.organisation_invites enable row level security;
revoke all on public.organisation_invites from anon, authenticated, service_role;

create function public.create_organisation(p_actor uuid, p_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not exists (select 1 from public.profiles where user_id=p_actor and not is_operator) then return null; end if;
  if p_name is null or length(trim(p_name)) not between 1 and 160 then return null; end if;
  insert into public.organisations(name) values(trim(p_name)) returning id into v_id;
  insert into public.org_memberships(org_id,user_id,role) values(v_id,p_actor,'owner');
  return v_id;
end $$;

create function public.create_organisation_invite(p_actor uuid, p_org uuid, p_role text, p_hash text)
returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v_expiry timestamptz;
begin
  if not exists (select 1 from public.org_memberships where user_id=p_actor and org_id=p_org and role='owner') then return null; end if;
  if p_role is null or p_role not in ('approver','member') then return null; end if;
  insert into public.organisation_invites(org_id,token_hash,role,created_by)
    values(p_org,p_hash,p_role,p_actor) returning expires_at into v_expiry;
  return v_expiry;
end $$;

create function public.accept_organisation_invite(p_actor uuid, p_hash text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_inv public.organisation_invites;
begin
  if not exists (select 1 from public.profiles where user_id=p_actor and not is_operator) then return null; end if;
  select * into v_inv from public.organisation_invites where token_hash=p_hash for update;
  if not found or v_inv.expires_at <= now() then return null; end if;
  if v_inv.accepted_by = p_actor then return v_inv.org_id; end if;
  if v_inv.accepted_by is not null then return null; end if;
  if exists (select 1 from public.org_memberships where org_id=v_inv.org_id and user_id=p_actor) then return v_inv.org_id; end if;
  insert into public.org_memberships(org_id,user_id,role) values(v_inv.org_id,p_actor,v_inv.role)
    on conflict (org_id,user_id) do nothing;
  update public.organisation_invites set accepted_by=p_actor,accepted_at=now() where id=v_inv.id;
  return v_inv.org_id;
end $$;

revoke all on function public.create_organisation(uuid,text), public.create_organisation_invite(uuid,uuid,text,text),
  public.accept_organisation_invite(uuid,text) from public, anon, authenticated;
grant execute on function public.create_organisation(uuid,text), public.create_organisation_invite(uuid,uuid,text,text),
  public.accept_organisation_invite(uuid,text) to service_role;
