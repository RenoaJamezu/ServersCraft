
-- ============================================================
-- ServersCraft
-- Migration 001: Core Identity and Servers
-- Version: 1.0
-- ============================================================

begin;

-- ============================================================
-- 1. PROFILES
-- ============================================================

create table public.profiles (
    id uuid primary key
        references auth.users(id) on delete restrict,

    display_name text
        check (
            display_name is null
            or char_length(display_name) <= 80
        ),

    avatar_path text,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

-- ============================================================
-- 2. UPDATED-AT TRIGGER
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    new.updated_at := pg_catalog.now();
    return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

-- ============================================================
-- 3. AUTOMATIC PROFILE CREATION
-- ============================================================

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.profiles (
        id,
        display_name
    )
    values (
        new.id,
        nullif(
            pg_catalog.btrim(
                new.raw_user_meta_data ->> 'display_name'
            ),
            ''
        )
    )
    on conflict (id) do nothing;

    return new;
end;
$$;

revoke all on function public.handle_new_auth_user()
from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_auth_user();

-- ============================================================
-- 4. SERVERS
-- ============================================================

create table public.servers (
    id uuid primary key default gen_random_uuid(),

    owner_user_id uuid not null
        references public.profiles(id) on delete restrict,

    name text not null
        check (
            char_length(pg_catalog.btrim(name)) between 2 and 80
        ),

    description text
        check (
            description is null
            or char_length(description) <= 2000
        ),

    slug text not null unique
        check (
            slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
            and char_length(slug) between 3 and 60
        ),

    payment_enabled boolean not null default false,

    currency_code varchar(3) not null default 'PHP'
        check (currency_code ~ '^[A-Z]{3}$'),

    timezone text not null default 'Asia/Manila',

    status text not null default 'active'
        check (
            status in ('active', 'suspended', 'deleted')
        ),

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,

    constraint servers_deleted_at_check
        check (
            (
                status = 'deleted'
                and deleted_at is not null
            )
            or
            (
                status <> 'deleted'
                and deleted_at is null
            )
        )
);

create trigger servers_set_updated_at
before update on public.servers
for each row
execute function public.set_updated_at();

create index servers_owner_user_id_idx
on public.servers(owner_user_id);

-- ============================================================
-- 5. SERVER MEMBERSHIPS
-- ============================================================

create table public.server_memberships (
    id uuid primary key default gen_random_uuid(),

    server_id uuid not null
        references public.servers(id) on delete restrict,

    user_id uuid not null
        references public.profiles(id) on delete restrict,

    minecraft_username text
        check (
            minecraft_username is null
            or char_length(
                pg_catalog.btrim(minecraft_username)
            ) between 1 and 32
        ),

    discord_username text
        check (
            discord_username is null
            or char_length(
                pg_catalog.btrim(discord_username)
            ) <= 100
        ),

    membership_kind text not null default 'player'
        check (
            membership_kind in ('player', 'staff', 'owner')
        ),

    access_status text not null default 'active'
        check (
            access_status in (
                'active',
                'banned',
                'removed',
                'left'
            )
        ),

    joined_at timestamptz,
    left_at timestamptz,

    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),

    constraint server_memberships_server_user_unique
        unique (server_id, user_id),

    constraint server_memberships_server_id_id_unique
        unique (server_id, id),

    constraint server_memberships_left_at_check
        check (
            (
                access_status in ('left', 'removed')
                and left_at is not null
            )
            or
            (
                access_status in ('active', 'banned')
                and left_at is null
            )
        ),

    constraint server_memberships_owner_active_check
        check (
            membership_kind <> 'owner'
            or access_status = 'active'
        )
);

-- Minecraft usernames are unique within a server,
-- ignoring capitalization.

create unique index server_memberships_minecraft_username_unique
on public.server_memberships (
    server_id,
    pg_catalog.lower(minecraft_username)
)
where minecraft_username is not null;

-- Only one Owner membership per server.

create unique index server_memberships_one_owner
on public.server_memberships(server_id)
where membership_kind = 'owner';

create index server_memberships_user_id_idx
on public.server_memberships(user_id);

create index server_memberships_server_status_idx
on public.server_memberships(server_id, access_status);

create trigger memberships_set_updated_at
before update on public.server_memberships
for each row
execute function public.set_updated_at();

-- ============================================================
-- 6. OWNER MEMBERSHIP INTEGRITY
-- ============================================================

-- Every server must have exactly one Owner membership.
-- That membership must belong to servers.owner_user_id.
--
-- This is a deferred constraint trigger because server creation
-- inserts the server and Owner membership in one transaction.

create or replace function public.check_server_owner_integrity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_server_id uuid;
    v_owner_user_id uuid;
    v_owner_count integer;
    v_matching_owner_count integer;
begin
    if tg_table_name = 'servers' then
        if tg_op = 'DELETE' then
            v_server_id := old.id;
        else
            v_server_id := new.id;
        end if;
    else
        if tg_op = 'DELETE' then
            v_server_id := old.server_id;
        else
            v_server_id := new.server_id;
        end if;
    end if;

    select s.owner_user_id
    into v_owner_user_id
    from public.servers s
    where s.id = v_server_id;

    -- A server may have been deleted in the same transaction.
    if not found then
        return null;
    end if;

    select
        count(*)::integer,
        count(*) filter (
            where sm.user_id = v_owner_user_id
        )::integer
    into
        v_owner_count,
        v_matching_owner_count
    from public.server_memberships sm
    where sm.server_id = v_server_id
      and sm.membership_kind = 'owner'
      and sm.access_status = 'active';

    if v_owner_count <> 1
       or v_matching_owner_count <> 1 then
        raise exception
            'Server % must have exactly one active Owner membership matching owner_user_id',
            v_server_id
            using errcode = '23514';
    end if;

    return null;
end;
$$;

revoke all on function public.check_server_owner_integrity()
from public, anon, authenticated;

create constraint trigger servers_owner_integrity_check
after insert or update of owner_user_id
on public.servers
deferrable initially deferred
for each row
execute function public.check_server_owner_integrity();

create constraint trigger memberships_owner_integrity_check
after insert or update or delete
on public.server_memberships
deferrable initially deferred
for each row
execute function public.check_server_owner_integrity();

-- ============================================================
-- 7. SECURITY HELPER: IS SERVER OWNER
-- ============================================================

create or replace function public.is_server_owner(
    p_server_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.servers s
        where s.id = p_server_id
          and s.owner_user_id = (select auth.uid())
          and s.status <> 'deleted'
    );
$$;

-- ============================================================
-- 8. SECURITY HELPER: ACTIVE SERVER MEMBERSHIP
-- ============================================================

create or replace function public.has_active_server_membership(
    p_server_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (
        select 1
        from public.server_memberships sm
        join public.servers s
          on s.id = sm.server_id
        where sm.server_id = p_server_id
          and sm.user_id = (select auth.uid())
          and sm.access_status = 'active'
          and s.status = 'active'
    );
$$;

revoke all on function public.is_server_owner(uuid)
from public, anon, authenticated;

revoke all on function public.has_active_server_membership(uuid)
from public, anon, authenticated;

grant execute on function public.is_server_owner(uuid)
to authenticated;

grant execute on function public.has_active_server_membership(uuid)
to authenticated;

-- ============================================================
-- 9. SECURE SERVER CREATION
-- ============================================================

create or replace function public.create_server(
    p_name text,
    p_slug text,
    p_description text default null,
    p_payment_enabled boolean default false,
    p_currency_code varchar default 'PHP',
    p_timezone text default 'Asia/Manila'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
    v_user_id uuid;
    v_server_id uuid;
begin
    v_user_id := auth.uid();

    if v_user_id is null then
        raise exception 'Authentication required'
            using errcode = '28000';
    end if;

    if p_name is null
       or char_length(pg_catalog.btrim(p_name)) not between 2 and 80 then
        raise exception 'Server name must contain 2 to 80 characters'
            using errcode = '22023';
    end if;

    if p_slug is null
       or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       or char_length(p_slug) not between 3 and 60 then
        raise exception 'Invalid server slug'
            using errcode = '22023';
    end if;

    if p_currency_code is null
       or p_currency_code !~ '^[A-Z]{3}$' then
        raise exception 'Invalid currency code'
            using errcode = '22023';
    end if;

    if p_timezone is null
       or not exists (
            select 1
            from pg_catalog.pg_timezone_names
            where name = p_timezone
       ) then
        raise exception 'Invalid timezone'
            using errcode = '22023';
    end if;

    insert into public.profiles(id)
    values (v_user_id)
    on conflict (id) do nothing;

    insert into public.servers (
        owner_user_id,
        name,
        slug,
        description,
        payment_enabled,
        currency_code,
        timezone
    )
    values (
        v_user_id,
        pg_catalog.btrim(p_name),
        p_slug,
        nullif(pg_catalog.btrim(p_description), ''),
        coalesce(p_payment_enabled, false),
        p_currency_code,
        p_timezone
    )
    returning id into v_server_id;

    insert into public.server_memberships (
        server_id,
        user_id,
        membership_kind,
        access_status,
        joined_at
    )
    values (
        v_server_id,
        v_user_id,
        'owner',
        'active',
        pg_catalog.now()
    );

    return v_server_id;
end;
$$;

revoke all on function public.create_server(
    text, text, text, boolean, varchar, text
)
from public, anon, authenticated;

grant execute on function public.create_server(
    text, text, text, boolean, varchar, text
)
to authenticated;

-- ============================================================
-- 10. ENABLE ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.servers enable row level security;
alter table public.server_memberships enable row level security;

-- ============================================================
-- 11. PROFILE POLICIES
-- ============================================================

create policy profiles_select_own
on public.profiles
for select
to authenticated
using (
    id = (select auth.uid())
);

create policy profiles_update_own
on public.profiles
for update
to authenticated
using (
    id = (select auth.uid())
)
with check (
    id = (select auth.uid())
);

-- ============================================================
-- 12. SERVER POLICIES
-- ============================================================

create policy servers_select_accessible
on public.servers
for select
to authenticated
using (
    status <> 'deleted'
    and (
        owner_user_id = (select auth.uid())
        or (
            status = 'active'
            and public.has_active_server_membership(id)
        )
    )
);

-- No direct client INSERT, UPDATE or DELETE policies.
-- Server creation uses create_server().
-- Later server settings and lifecycle RPCs will be added
-- in subsequent migrations.

-- ============================================================
-- 13. MEMBERSHIP POLICIES
-- ============================================================

create policy memberships_select_own_or_owner
on public.server_memberships
for select
to authenticated
using (
    user_id = (select auth.uid())
    or public.is_server_owner(server_id)
);

-- No direct client INSERT, UPDATE or DELETE policies.
-- Join approval, bans, removals and ownership transfers
-- will use secure database functions.

-- ============================================================
-- 14. TABLE PRIVILEGES
-- ============================================================

revoke all on public.profiles
from anon, authenticated;

revoke all on public.servers
from anon, authenticated;

revoke all on public.server_memberships
from anon, authenticated;

grant select on public.profiles
to authenticated;

grant update (display_name, avatar_path)
on public.profiles
to authenticated;

grant select on public.servers
to authenticated;

grant select on public.server_memberships
to authenticated;

commit;

-- ============================================================
-- END MIGRATION 001
-- ============================================================
