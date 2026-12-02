
-- =========================================================
-- ServersCraft: Server role management RPCs
-- =========================================================

-- 1. Create a custom role
CREATE OR REPLACE FUNCTION public.create_server_role(
    p_server_id uuid,
    p_name text,
    p_description text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_role_id uuid;
    v_name text;
    v_description text;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_server_owner(p_server_id)
    THEN
        RAISE EXCEPTION 'Only the server owner can create roles'
            USING ERRCODE = '42501';
    END IF;

    v_name := btrim(COALESCE(p_name, ''));
    v_description := NULLIF(btrim(COALESCE(p_description, '')), '');

    IF char_length(v_name) < 2 OR char_length(v_name) > 40 THEN
        RAISE EXCEPTION 'Role name must be between 2 and 40 characters'
            USING ERRCODE = '22023';
    END IF;

    IF v_description IS NOT NULL
       AND char_length(v_description) > 500
    THEN
        RAISE EXCEPTION 'Role description cannot exceed 500 characters'
            USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.server_roles (
        server_id,
        name,
        description,
        is_system,
        created_by
    )
    VALUES (
        p_server_id,
        v_name,
        v_description,
        false,
        auth.uid()
    )
    RETURNING id INTO v_role_id;

    RETURN v_role_id;
END;
$function$;


-- 2. Update a role's name and description.
-- System role names are protected, but descriptions can be edited.
CREATE OR REPLACE FUNCTION public.update_server_role(
    p_server_id uuid,
    p_role_id uuid,
    p_name text,
    p_description text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_role public.server_roles%ROWTYPE;
    v_name text;
    v_description text;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_server_owner(p_server_id)
    THEN
        RAISE EXCEPTION 'Only the server owner can update roles'
            USING ERRCODE = '42501';
    END IF;

    v_name := btrim(COALESCE(p_name, ''));
    v_description := NULLIF(btrim(COALESCE(p_description, '')), '');

    IF char_length(v_name) < 2 OR char_length(v_name) > 40 THEN
        RAISE EXCEPTION 'Role name must be between 2 and 40 characters'
            USING ERRCODE = '22023';
    END IF;

    IF v_description IS NOT NULL
       AND char_length(v_description) > 500
    THEN
        RAISE EXCEPTION 'Role description cannot exceed 500 characters'
            USING ERRCODE = '22023';
    END IF;

    SELECT *
    INTO v_role
    FROM public.server_roles
    WHERE id = p_role_id
      AND server_id = p_server_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Role not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF v_role.is_system AND v_role.name <> v_name THEN
        RAISE EXCEPTION 'Built-in role names cannot be changed'
            USING ERRCODE = '42501';
    END IF;

    UPDATE public.server_roles
    SET
        name = v_name,
        description = v_description
    WHERE id = p_role_id
      AND server_id = p_server_id;

    RETURN p_role_id;
END;
$function$;


-- 3. Replace all permissions assigned to a role.
CREATE OR REPLACE FUNCTION public.set_server_role_permissions(
    p_server_id uuid,
    p_role_id uuid,
    p_permission_keys text[]
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_invalid_permissions text[];
    v_count integer;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_server_owner(p_server_id)
    THEN
        RAISE EXCEPTION 'Only the server owner can manage role permissions'
            USING ERRCODE = '42501';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.server_roles
        WHERE id = p_role_id
          AND server_id = p_server_id
    ) THEN
        RAISE EXCEPTION 'Role not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF p_permission_keys IS NULL THEN
        RAISE EXCEPTION 'Permission list cannot be null'
            USING ERRCODE = '22023';
    END IF;

    SELECT array_agg(permission_key)
    INTO v_invalid_permissions
    FROM (
        SELECT DISTINCT requested.permission_key
        FROM unnest(p_permission_keys) AS requested(permission_key)
        LEFT JOIN public.server_permission_catalog AS catalog
          ON catalog.permission_key = requested.permission_key
         AND catalog.is_assignable_to_staff = true
        WHERE catalog.permission_key IS NULL
    ) AS invalid;

    IF v_invalid_permissions IS NOT NULL THEN
        RAISE EXCEPTION 'Invalid or non-assignable permissions: %',
            array_to_string(v_invalid_permissions, ', ')
            USING ERRCODE = '22023';
    END IF;

    DELETE FROM public.server_role_permissions
    WHERE server_id = p_server_id
      AND role_id = p_role_id;

    INSERT INTO public.server_role_permissions (
        server_id,
        role_id,
        permission_key
    )
    SELECT DISTINCT
        p_server_id,
        p_role_id,
        requested.permission_key
    FROM unnest(p_permission_keys) AS requested(permission_key);

    GET DIAGNOSTICS v_count = ROW_COUNT;

    RETURN v_count;
END;
$function$;


-- 4. Delete custom roles only.
-- Assigned roles cannot be deleted.
CREATE OR REPLACE FUNCTION public.delete_server_role(
    p_server_id uuid,
    p_role_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
    v_is_system boolean;
BEGIN
    IF auth.uid() IS NULL
       OR NOT public.is_server_owner(p_server_id)
    THEN
        RAISE EXCEPTION 'Only the server owner can delete roles'
            USING ERRCODE = '42501';
    END IF;

    SELECT is_system
    INTO v_is_system
    FROM public.server_roles
    WHERE id = p_role_id
      AND server_id = p_server_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Role not found'
            USING ERRCODE = 'P0002';
    END IF;

    IF v_is_system THEN
        RAISE EXCEPTION 'Built-in roles cannot be deleted'
            USING ERRCODE = '42501';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.server_staff_assignments
        WHERE server_id = p_server_id
          AND role_id = p_role_id
    ) THEN
        RAISE EXCEPTION 'This role is assigned to staff. Reassign those staff members before deleting it.'
            USING ERRCODE = '23503';
    END IF;

    DELETE FROM public.server_roles
    WHERE id = p_role_id
      AND server_id = p_server_id;

    RETURN true;
END;
$function$;


-- =========================================================
-- Permissions
-- =========================================================

REVOKE ALL ON FUNCTION public.create_server_role(uuid, text, text)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.update_server_role(uuid, uuid, text, text)
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.set_server_role_permissions(uuid, uuid, text[])
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON FUNCTION public.delete_server_role(uuid, uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_server_role(uuid, text, text)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.update_server_role(uuid, uuid, text, text)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.set_server_role_permissions(uuid, uuid, text[])
TO authenticated;

GRANT EXECUTE ON FUNCTION public.delete_server_role(uuid, uuid)
TO authenticated;
