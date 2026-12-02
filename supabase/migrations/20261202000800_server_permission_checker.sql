
-- ============================================================
-- ServersCraft: Server permission checker
-- ============================================================

CREATE OR REPLACE FUNCTION public.has_server_permission(
    p_server_id uuid,
    p_permission_key text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT
        COALESCE(
            public.is_server_owner(p_server_id),
            false
        )
        OR EXISTS (
            SELECT 1
            FROM public.servers AS server
            JOIN public.server_memberships AS membership
                ON membership.server_id = server.id
            JOIN public.server_role_permissions AS role_permission
                ON role_permission.server_id = membership.server_id
                AND role_permission.role_id = membership.role_id
            JOIN public.server_permission_catalog AS permission
                ON permission.permission_key = role_permission.permission_key
            WHERE server.id = p_server_id
              AND server.status = 'active'
              AND membership.user_id = auth.uid()
              AND membership.membership_kind = 'staff'
              AND membership.access_status = 'active'
              AND role_permission.permission_key = p_permission_key
              AND permission.is_assignable_to_staff = true
        );
$function$;

REVOKE ALL
ON FUNCTION public.has_server_permission(uuid, text)
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION public.has_server_permission(uuid, text)
TO authenticated;
