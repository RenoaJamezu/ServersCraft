
begin;

-- The return type is changing, so drop the existing function first.
drop function if exists public.discover_servers(text);

-- Public discovery results include only the owner's public username.
create function public.discover_servers(p_search text default null)
returns table (
  server_id uuid,
  name text,
  slug text,
  description text,
  currency_code character varying,
  monthly_fee numeric,
  owner_username text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    s.id,
    s.name,
    s.slug,
    s.description,
    s.currency_code,
    s.monthly_fee,
    p.username
  from public.servers as s
  join public.profiles as p
    on p.id = s.owner_user_id
  where s.status = 'active'
    and s.is_public = true
    and (
      nullif(btrim(p_search), '') is null
      or s.name ilike '%' || btrim(p_search) || '%'
      or s.slug ilike '%' || btrim(p_search) || '%'
    )
  order by s.created_at desc;
$function$;

revoke all on function public.discover_servers(text)
from public, anon, authenticated;

grant execute on function public.discover_servers(text)
to anon, authenticated;


-- Authenticated overview results preserve server visibility rules.
create or replace function public.list_accessible_servers()
returns table (
  id uuid,
  name text,
  slug text,
  description text,
  payment_enabled boolean,
  currency_code character varying,
  timezone text,
  status text,
  created_at timestamp with time zone,
  owner_username text
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    s.id,
    s.name,
    s.slug,
    s.description,
    s.payment_enabled,
    s.currency_code,
    s.timezone,
    s.status,
    s.created_at,
    p.username
  from public.servers as s
  join public.profiles as p
    on p.id = s.owner_user_id
  where auth.uid() is not null
    and s.status <> 'deleted'
    and (
      s.owner_user_id = auth.uid()
      or exists (
        select 1
        from public.server_memberships as sm
        where sm.server_id = s.id
          and sm.user_id = auth.uid()
          and sm.access_status = 'active'
      )
    )
  order by s.created_at desc;
$function$;

revoke all on function public.list_accessible_servers()
from public, anon, authenticated;

grant execute on function public.list_accessible_servers()
to authenticated;

commit;
