
BEGIN;

-- =========================================================
-- 1. Replace display_name with username
-- =========================================================

ALTER TABLE public.profiles
    RENAME COLUMN display_name TO username;

ALTER TABLE public.profiles
    ALTER COLUMN username SET NOT NULL;

ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_username_format_check
    CHECK (username ~ '^[A-Za-z0-9_]{3,20}$');

-- Kurasuo and kurasuo are considered the same username.
CREATE UNIQUE INDEX profiles_username_lower_unique_idx
    ON public.profiles (pg_catalog.lower(username));


-- =========================================================
-- 2. Restrict profile updates
-- =========================================================

-- Users must not update their username through normal table access.
REVOKE UPDATE ON TABLE public.profiles FROM authenticated;
REVOKE UPDATE (username, avatar_path)
    ON TABLE public.profiles FROM authenticated;

-- Avatar updates remain allowed.
GRANT UPDATE (avatar_path)
    ON TABLE public.profiles TO authenticated;


-- =========================================================
-- 3. Update automatic profile creation after signup
-- =========================================================

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_username text;
BEGIN
    v_username := pg_catalog.btrim(
        new.raw_user_meta_data ->> 'username'
    );

    IF v_username IS NULL
       OR v_username !~ '^[A-Za-z0-9_]{3,20}$' THEN
        RAISE EXCEPTION 'A valid username is required'
            USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.profiles (
        id,
        username
    )
    VALUES (
        new.id,
        v_username
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN new;
END;
$function$;


-- =========================================================
-- 4. Update create_server()
-- =========================================================

-- The profile must already exist. The Auth signup trigger
-- is responsible for creating it with a valid username.

CREATE OR REPLACE FUNCTION public.create_server(
    p_name text,
    p_slug text,
    p_description text DEFAULT NULL,
    p_payment_enabled boolean DEFAULT false,
    p_currency_code character varying DEFAULT 'PHP',
    p_timezone text DEFAULT 'Asia/Manila'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_user_id uuid;
    v_server_id uuid;
BEGIN
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '28000';
    END IF;

    IF p_name IS NULL
       OR pg_catalog.char_length(pg_catalog.btrim(p_name))
          NOT BETWEEN 2 AND 80 THEN
        RAISE EXCEPTION 'Server name must contain 2 to 80 characters'
            USING ERRCODE = '22023';
    END IF;

    IF p_slug IS NULL
       OR p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
       OR pg_catalog.char_length(p_slug) NOT BETWEEN 3 AND 60 THEN
        RAISE EXCEPTION 'Invalid server slug'
            USING ERRCODE = '22023';
    END IF;

    IF p_currency_code IS NULL
       OR p_currency_code !~ '^[A-Z]{3}$' THEN
        RAISE EXCEPTION 'Invalid currency code'
            USING ERRCODE = '22023';
    END IF;

    IF p_timezone IS NULL
       OR NOT EXISTS (
            SELECT 1
            FROM pg_catalog.pg_timezone_names
            WHERE name = p_timezone
       ) THEN
        RAISE EXCEPTION 'Invalid timezone'
            USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_user_id
    ) THEN
        RAISE EXCEPTION 'Account profile is missing'
            USING ERRCODE = '23514';
    END IF;

    INSERT INTO public.servers (
        owner_user_id,
        name,
        slug,
        description,
        payment_enabled,
        currency_code,
        timezone
    )
    VALUES (
        v_user_id,
        pg_catalog.btrim(p_name),
        p_slug,
        NULLIF(pg_catalog.btrim(p_description), ''),
        COALESCE(p_payment_enabled, false),
        p_currency_code,
        p_timezone
    )
    RETURNING id INTO v_server_id;

    INSERT INTO public.server_memberships (
        server_id,
        user_id,
        membership_kind,
        access_status,
        joined_at
    )
    VALUES (
        v_server_id,
        v_user_id,
        'owner',
        'active',
        pg_catalog.now()
    );

    RETURN v_server_id;
END;
$function$;

COMMIT;
