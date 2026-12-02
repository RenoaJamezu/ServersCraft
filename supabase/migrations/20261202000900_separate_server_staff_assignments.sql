
-- ============================================================
-- ServersCraft: Separate staff assignments from memberships
-- ============================================================

BEGIN;

-- 1. Create independent staff assignments.
CREATE TABLE public.server_staff_assignments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

    server_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role_id uuid NOT NULL,

    assigned_by uuid REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT server_staff_assignments_server_user_unique
        UNIQUE (server_id, user_id),

    CONSTRAINT server_staff_assignments_role_fkey
        FOREIGN KEY (server_id, role_id)
        REFERENCES public.server_roles(server_id, id)
        ON DELETE RESTRICT,

    CONSTRAINT server_staff_assignments_membership_fkey
        FOREIGN KEY (server_id, user_id)
        REFERENCES public.server_memberships(server_id, user_id)
        ON DELETE CASCADE
);

CREATE INDEX server_staff_assignments_user_idx
ON public.server_staff_assignments(user_id);

CREATE INDEX server_staff_assignments_role_idx
ON public.server_staff_assignments(server_id, role_id);


-- 2. Enable RLS.
ALTER TABLE public.server_staff_assignments ENABLE ROW LEVEL SECURITY;

-- Owners can see all assignments for their server.
-- Staff can see only their own assignment.
CREATE POLICY server_staff_assignments_select
ON public.server_staff_assignments
FOR SELECT
TO authenticated
USING (
    public.is_server_owner(server_id)
    OR user_id = (SELECT auth.uid())
);

-- Only owners can directly modify assignments.
-- Future staff-management RPCs will perform validated changes.
CREATE POLICY server_staff_assignments_owner_insert
ON public.server_staff_assignments
FOR INSERT
TO authenticated
WITH CHECK (public.is_server_owner(server_id));

CREATE POLICY server_staff_assignments_owner_update
ON public.server_staff_assignments
FOR UPDATE
TO authenticated
USING (public.is_server_owner(server_id))
WITH CHECK (public.is_server_owner(server_id));

CREATE POLICY server_staff_assignments_owner_delete
ON public.server_staff_assignments
FOR DELETE
TO authenticated
USING (public.is_server_owner(server_id));

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.server_staff_assignments
TO authenticated;


-- 3. Transfer existing staff role assignments.
INSERT INTO public.server_staff_assignments (
    server_id,
    user_id,
    role_id,
    assigned_by
)
SELECT
    membership.server_id,
    membership.user_id,
    membership.role_id,
    server.owner_user_id
FROM public.server_memberships AS membership
JOIN public.servers AS server
    ON server.id = membership.server_id
WHERE membership.membership_kind = 'staff'
  AND membership.role_id IS NOT NULL
ON CONFLICT (server_id, user_id) DO NOTHING;


-- 4. Remove the old membership role constraints and column.
ALTER TABLE public.server_memberships
DROP CONSTRAINT IF EXISTS server_memberships_role_fkey;

ALTER TABLE public.server_memberships
DROP CONSTRAINT IF EXISTS server_memberships_role_kind_check;

DROP INDEX IF EXISTS public.server_memberships_server_role_idx;

ALTER TABLE public.server_memberships
DROP COLUMN IF EXISTS role_id;


-- 5. Update permission checker to use independent assignments.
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
                AND membership.user_id = auth.uid()
            JOIN public.server_staff_assignments AS assignment
                ON assignment.server_id = membership.server_id
                AND assignment.user_id = membership.user_id
            JOIN public.server_role_permissions AS role_permission
                ON role_permission.server_id = assignment.server_id
                AND role_permission.role_id = assignment.role_id
            JOIN public.server_permission_catalog AS permission
                ON permission.permission_key = role_permission.permission_key
            WHERE server.id = p_server_id
              AND server.status = 'active'
              AND membership.access_status = 'active'
              AND membership.membership_kind IN ('player', 'staff')
              AND assignment.user_id = auth.uid()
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


-- 6. Maintain assignment timestamps.
CREATE TRIGGER server_staff_assignments_set_updated_at
BEFORE UPDATE ON public.server_staff_assignments
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

COMMIT;
