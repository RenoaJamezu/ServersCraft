
-- Returns the effective permissions of the authenticated user
-- for a specific server.
--
-- Owners receive every catalog permission.
-- Staff receive only permissions granted by their assigned role.
-- Users without access receive no rows.

CREATE OR REPLACE FUNCTION public.get_server_permissions(
    p_server_id uuid
)
RETURNS TABLE (
    permission_key text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$

    -- Server owner: all permissions.
    SELECT catalog.permission_key
    FROM public.server_permission_catalog AS catalog
    WHERE EXISTS (
        SELECT 1
        FROM public.servers AS server
        WHERE server.id = p_server_id
          AND server.owner_user_id = auth.uid()
          AND server.status <> 'deleted'
    )

    UNION

    -- Staff: permissions granted through their assigned role.
    SELECT catalog.permission_key
    FROM public.server_staff_assignments AS assignment
    JOIN public.server_roles AS role
      ON role.id = assignment.role_id
     AND role.server_id = assignment.server_id
    JOIN public.server_role_permissions AS role_permission
      ON role_permission.server_id = role.server_id
     AND role_permission.role_id = role.id
    JOIN public.server_permission_catalog AS catalog
      ON catalog.permission_key = role_permission.permission_key
    JOIN public.servers AS server
      ON server.id = assignment.server_id
    WHERE assignment.server_id = p_server_id
      AND assignment.user_id = auth.uid()
      AND auth.uid() IS NOT NULL
      AND server.status = 'active'
      AND catalog.is_assignable_to_staff = true;

$function$;

REVOKE ALL ON FUNCTION public.get_server_permissions(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_server_permissions(uuid)
TO authenticated;
