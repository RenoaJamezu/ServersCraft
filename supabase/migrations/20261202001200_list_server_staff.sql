
-- Allows the server owner and staff with staff.view
-- to read the staff list without exposing profile data
-- through broader table-level RLS policies.

CREATE OR REPLACE FUNCTION public.list_server_staff(
    p_server_id uuid
)
RETURNS TABLE (
    staff_user_id uuid,
    username text,
    role_id uuid,
    role_name text,
    role_description text,
    assigned_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    IF NOT public.is_server_owner(p_server_id)
       AND NOT public.has_server_permission(
           p_server_id,
           'staff.view'
       )
    THEN
        RAISE EXCEPTION 'You do not have permission to view staff'
            USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT
        assignment.user_id,
        profile.username,
        assignment.role_id,
        role.name,
        role.description,
        assignment.created_at
    FROM public.server_staff_assignments AS assignment
    JOIN public.profiles AS profile
      ON profile.id = assignment.user_id
    JOIN public.server_roles AS role
      ON role.id = assignment.role_id
     AND role.server_id = assignment.server_id
    WHERE assignment.server_id = p_server_id
    ORDER BY
        role.name,
        profile.username;
END;
$function$;

REVOKE ALL ON FUNCTION public.list_server_staff(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.list_server_staff(uuid)
TO authenticated;
