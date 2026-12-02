
BEGIN;

-- ============================================================
-- 1. Search an existing ServersCraft account by exact username
-- ============================================================

CREATE OR REPLACE FUNCTION public.search_server_staff_account(
    p_server_id uuid,
    p_username text
)
RETURNS TABLE (
    user_id uuid,
    username text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_username text := pg_catalog.btrim(p_username);
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_server_owner(p_server_id) THEN
        RAISE EXCEPTION 'Only the server owner can search for staff accounts';
    END IF;

    IF v_username IS NULL
       OR pg_catalog.char_length(v_username) NOT BETWEEN 3 AND 20 THEN
        RAISE EXCEPTION 'Enter a valid username';
    END IF;

    RETURN QUERY
    SELECT
        profile.id,
        profile.username
    FROM public.profiles AS profile
    WHERE pg_catalog.lower(profile.username)
        = pg_catalog.lower(v_username)
      AND profile.id <> v_actor_id
    LIMIT 1;
END;
$function$;


-- ============================================================
-- 2. Assign an account to a staff role
-- ============================================================

CREATE OR REPLACE FUNCTION public.assign_server_staff(
    p_server_id uuid,
    p_user_id uuid,
    p_role_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_assignment_id uuid;
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_server_owner(p_server_id) THEN
        RAISE EXCEPTION 'Only the server owner can assign staff';
    END IF;

    IF p_user_id IS NULL OR p_role_id IS NULL THEN
        RAISE EXCEPTION 'User and role are required';
    END IF;

    IF p_user_id = v_actor_id THEN
        RAISE EXCEPTION 'The server owner already has full access';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.servers AS server
        WHERE server.id = p_server_id
          AND server.status <> 'deleted'
    ) THEN
        RAISE EXCEPTION 'Server not found';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles AS profile
        WHERE profile.id = p_user_id
    ) THEN
        RAISE EXCEPTION 'ServersCraft account not found';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.server_roles AS role
        WHERE role.id = p_role_id
          AND role.server_id = p_server_id
    ) THEN
        RAISE EXCEPTION 'Invalid role for this server';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.server_staff_assignments AS assignment
        WHERE assignment.server_id = p_server_id
          AND assignment.user_id = p_user_id
    ) THEN
        RAISE EXCEPTION 'This account is already a staff member';
    END IF;

    INSERT INTO public.server_staff_assignments (
        server_id,
        user_id,
        role_id,
        assigned_by
    )
    VALUES (
        p_server_id,
        p_user_id,
        p_role_id,
        v_actor_id
    )
    RETURNING id INTO v_assignment_id;

    RETURN v_assignment_id;
END;
$function$;


-- ============================================================
-- 3. Change an existing staff member's role
-- ============================================================

CREATE OR REPLACE FUNCTION public.change_server_staff_role(
    p_server_id uuid,
    p_user_id uuid,
    p_role_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_assignment_id uuid;
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_server_owner(p_server_id) THEN
        RAISE EXCEPTION 'Only the server owner can change staff roles';
    END IF;

    IF p_user_id IS NULL OR p_role_id IS NULL THEN
        RAISE EXCEPTION 'User and role are required';
    END IF;

    IF p_user_id = v_actor_id THEN
        RAISE EXCEPTION 'The server owner does not have a staff role';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.server_roles AS role
        WHERE role.id = p_role_id
          AND role.server_id = p_server_id
    ) THEN
        RAISE EXCEPTION 'Invalid role for this server';
    END IF;

    UPDATE public.server_staff_assignments AS assignment
    SET
        role_id = p_role_id,
        assigned_by = v_actor_id
    WHERE assignment.server_id = p_server_id
      AND assignment.user_id = p_user_id
    RETURNING assignment.id INTO v_assignment_id;

    IF v_assignment_id IS NULL THEN
        RAISE EXCEPTION 'Staff assignment not found';
    END IF;

    RETURN v_assignment_id;
END;
$function$;


-- ============================================================
-- 4. Remove staff access
-- ============================================================

CREATE OR REPLACE FUNCTION public.remove_server_staff(
    p_server_id uuid,
    p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_deleted_count integer;
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_server_owner(p_server_id) THEN
        RAISE EXCEPTION 'Only the server owner can remove staff';
    END IF;

    IF p_user_id IS NULL OR p_user_id = v_actor_id THEN
        RAISE EXCEPTION 'Invalid staff account';
    END IF;

    DELETE FROM public.server_staff_assignments AS assignment
    WHERE assignment.server_id = p_server_id
      AND assignment.user_id = p_user_id;

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    IF v_deleted_count = 0 THEN
        RAISE EXCEPTION 'Staff assignment not found';
    END IF;

    RETURN true;
END;
$function$;


-- ============================================================
-- 5. Restrict function execution
-- ============================================================

REVOKE ALL ON FUNCTION
    public.search_server_staff_account(uuid, text)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION
    public.assign_server_staff(uuid, uuid, uuid)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION
    public.change_server_staff_role(uuid, uuid, uuid)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION
    public.remove_server_staff(uuid, uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
    public.search_server_staff_account(uuid, text)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.assign_server_staff(uuid, uuid, uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.change_server_staff_role(uuid, uuid, uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.remove_server_staff(uuid, uuid)
TO authenticated;

COMMIT;
