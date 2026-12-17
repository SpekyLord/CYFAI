-- Hosted and local Supabase may grant service_role table writes by default.
-- Keep all financial writes behind the checked SECURITY DEFINER RPCs.
revoke insert, update, delete, truncate, references, trigger on all tables in schema public from service_role;
grant insert, update on public.profiles, public.organisations, public.org_memberships to service_role;
alter default privileges in schema public revoke insert, update, delete, truncate, references, trigger on tables from service_role;
