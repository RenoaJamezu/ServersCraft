BEGIN;

CREATE OR REPLACE FUNCTION public.resolve_username_login(
    p_username text
)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_user_id uuid;
BEGIN
    IF p_username IS NULL
       OR p_username !~ '^[A-Za-z0-9_]{3,20}$' THEN
        RETURN NULL;
    END IF;

    SELECT p.id
    INTO v_user_id
    FROM public.profiles AS p
    WHERE pg_catalog.lower(p.username) =
          pg_catalog.lower(p_username)
    LIMIT 1;

    RETURN v_user_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.resolve_username_login(text)
    FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.resolve_username_login(text)
    TO service_role;

COMMIT;