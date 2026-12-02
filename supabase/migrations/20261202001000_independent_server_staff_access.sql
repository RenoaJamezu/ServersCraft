
-- ============================================================
-- ServersCraft: Independent staff access
-- ============================================================

BEGIN;

-- 1. Remove the dependency on player/server membership.
ALTER TABLE public.server_staff_assignments
DROP CONSTRAINT IF EXISTS server_staff_assignments_membership_fkey;

-- Staff assignments belong to registered accounts directly.
ALTER TABLE public.server_staff_assignments
ADD CONSTRAINT server_staff_assignments_user_fkey
FOREIGN KEY (user_id)
REFERENCES public.profiles(id)
ON DELETE RESTRICT;


-- 2. Helper: check whether the current user is assigned as staff.
CREATE OR REPLACE FUNCTION public.has_server_staff_assignment(
    p_server_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT
        auth.uid() IS NOT NULL
        AND EXISTS (
            SELECT 1
            FROM public.server_staff_assignments AS assignment
            JOIN public.servers AS server
                ON server.id = assignment.server_id
            WHERE assignment.server_id = p_server_id
              AND assignment.user_id = auth.uid()
              AND server.status <> 'deleted'
        );
$function$;

REVOKE ALL
ON FUNCTION public.has_server_staff_assignment(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION public.has_server_staff_assignment(uuid)
TO authenticated;


-- 3. Update the permission checker.
-- Player membership is no longer required for staff permissions.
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
            JOIN public.server_staff_assignments AS assignment
                ON assignment.server_id = server.id
                AND assignment.user_id = auth.uid()
            JOIN public.server_role_permissions AS role_permission
                ON role_permission.server_id = assignment.server_id
                AND role_permission.role_id = assignment.role_id
            JOIN public.server_permission_catalog AS permission
                ON permission.permission_key = role_permission.permission_key
            WHERE server.id = p_server_id
              AND server.status = 'active'
              AND auth.uid() IS NOT NULL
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


-- 4. Update accessible server listing.
-- Preserve the exact existing return structure.
CREATE OR REPLACE FUNCTION public.list_accessible_servers()
RETURNS TABLE (
    id uuid,
    name text,
    slug text,
    description text,
    payment_enabled boolean,
    currency_code character varying,
    timezone text,
    status text,
    created_at timestamptz,
    owner_username text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
    SELECT
        server.id,
        server.name,
        server.slug,
        server.description,
        server.payment_enabled,
        server.currency_code,
        server.timezone,
        server.status,
        server.created_at,
        profile.username
    FROM public.servers AS server
    JOIN public.profiles AS profile
        ON profile.id = server.owner_user_id
    WHERE auth.uid() IS NOT NULL
      AND server.status <> 'deleted'
      AND (
          server.owner_user_id = auth.uid()

          OR EXISTS (
              SELECT 1
              FROM public.server_memberships AS membership
              WHERE membership.server_id = server.id
                AND membership.user_id = auth.uid()
                AND membership.access_status = 'active'
          )

          OR EXISTS (
              SELECT 1
              FROM public.server_staff_assignments AS assignment
              WHERE assignment.server_id = server.id
                AND assignment.user_id = auth.uid()
          )
      )
    ORDER BY server.created_at DESC;
$function$;


-- 5. Update server SELECT policy.
-- Preserve owner and active-member access while adding staff access.
DROP POLICY IF EXISTS servers_select_accessible
ON public.servers;

CREATE POLICY servers_select_accessible
ON public.servers
FOR SELECT
TO authenticated
USING (
    status <> 'deleted'
    AND (
        owner_user_id = (SELECT auth.uid())
        OR public.has_active_server_membership(id)
        OR public.has_server_staff_assignment(id)
    )
);

COMMIT;
