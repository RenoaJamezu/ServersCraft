
-- ============================================================
-- ServersCraft: Staff roles and permissions
-- ============================================================

-- 1. Permission catalog
CREATE TABLE public.server_permission_catalog (
    permission_key text PRIMARY KEY,
    category text NOT NULL,
    label text NOT NULL,
    description text NOT NULL,
    is_assignable_to_staff boolean NOT NULL DEFAULT true
);

ALTER TABLE public.server_permission_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY server_permission_catalog_select_authenticated
ON public.server_permission_catalog
FOR SELECT
TO authenticated
USING (true);

GRANT SELECT ON public.server_permission_catalog TO authenticated;


-- 2. Per-server role definitions
CREATE TABLE public.server_roles (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    server_id uuid NOT NULL
        REFERENCES public.servers(id) ON DELETE CASCADE,
    name text NOT NULL,
    description text,
    is_system boolean NOT NULL DEFAULT false,
    created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT server_roles_server_id_id_unique
        UNIQUE (server_id, id),

    CONSTRAINT server_roles_name_check
        CHECK (
            char_length(btrim(name)) BETWEEN 2 AND 40
            AND name = btrim(name)
        ),

    CONSTRAINT server_roles_description_check
        CHECK (
            description IS NULL
            OR char_length(description) <= 500
        )
);

CREATE UNIQUE INDEX server_roles_server_name_unique
ON public.server_roles (server_id, lower(name));

CREATE INDEX server_roles_server_id_idx
ON public.server_roles (server_id);

ALTER TABLE public.server_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY server_roles_owner_all
ON public.server_roles
FOR ALL
TO authenticated
USING (public.is_server_owner(server_id))
WITH CHECK (public.is_server_owner(server_id));

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.server_roles TO authenticated;

CREATE TRIGGER server_roles_set_updated_at
BEFORE UPDATE ON public.server_roles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();


-- 3. Role permission grants
CREATE TABLE public.server_role_permissions (
    server_id uuid NOT NULL,
    role_id uuid NOT NULL,
    permission_key text NOT NULL,

    PRIMARY KEY (server_id, role_id, permission_key),

    CONSTRAINT server_role_permissions_role_fkey
        FOREIGN KEY (server_id, role_id)
        REFERENCES public.server_roles(server_id, id)
        ON DELETE CASCADE,

    CONSTRAINT server_role_permissions_permission_fkey
        FOREIGN KEY (permission_key)
        REFERENCES public.server_permission_catalog(permission_key)
        ON DELETE CASCADE
);

CREATE INDEX server_role_permissions_role_idx
ON public.server_role_permissions (server_id, role_id);

ALTER TABLE public.server_role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY server_role_permissions_owner_all
ON public.server_role_permissions
FOR ALL
TO authenticated
USING (public.is_server_owner(server_id))
WITH CHECK (public.is_server_owner(server_id));

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.server_role_permissions TO authenticated;


-- 4. Permission catalog entries
INSERT INTO public.server_permission_catalog
    (permission_key, category, label, description)
VALUES
    ('players.view', 'Players', 'View players', 'View the server player list and player details.'),
    ('players.create', 'Players', 'Add players', 'Add players to the server roster.'),
    ('players.update', 'Players', 'Edit players', 'Edit player information.'),
    ('players.delete', 'Players', 'Remove players', 'Remove players from the server roster.'),

    ('membership.view', 'Membership', 'View membership', 'View player membership information.'),
    ('membership.manage', 'Membership', 'Manage membership', 'Manage player membership status.'),

    ('payments.view', 'Payments', 'View payments', 'View player payment submissions and payment history.'),
    ('payments.approve', 'Payments', 'Approve payments', 'Approve submitted player payments.'),
    ('payments.reject', 'Payments', 'Reject payments', 'Reject submitted player payments.'),

    ('join_requests.view', 'Join Requests', 'View join requests', 'View pending and reviewed join requests.'),
    ('join_requests.approve', 'Join Requests', 'Approve join requests', 'Approve player join requests.'),
    ('join_requests.reject', 'Join Requests', 'Reject join requests', 'Reject player join requests.'),

    ('income.view', 'Finances', 'View income', 'View server income records.'),
    ('income.manage', 'Finances', 'Manage income', 'Create and manage manual income records.'),

    ('expenses.view', 'Finances', 'View expenses', 'View server expense records.'),
    ('expenses.manage', 'Finances', 'Manage expenses', 'Create and manage server expense records.'),

    ('reports.view', 'Reports', 'View reports', 'View server financial and activity reports.'),

    ('server.settings.view', 'Server Settings', 'View server settings', 'View server configuration.'),
    ('staff.view', 'Staff', 'View staff', 'View the server staff list.');

-- Deliberately not included in the staff permission catalog:
-- - Changing server ownership
-- - Managing staff roles and assigning staff
-- - Changing sensitive server-wide settings
-- Those actions remain owner-only.


-- 5. Add role assignment to server memberships
ALTER TABLE public.server_memberships
ADD COLUMN role_id uuid;


-- 6. Seed default roles for a server
CREATE OR REPLACE FUNCTION public.seed_server_default_roles(p_server_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_admin_id uuid;
    v_moderator_id uuid;
    v_finance_id uuid;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.servers
        WHERE id = p_server_id
    ) THEN
        RAISE EXCEPTION 'Server not found';
    END IF;

    INSERT INTO public.server_roles (
        server_id,
        name,
        description,
        is_system
    )
    VALUES (
        p_server_id,
        'Admin',
        'Broad operational access without owner-only controls.',
        true
    )
    RETURNING id INTO v_admin_id;

    INSERT INTO public.server_roles (
        server_id,
        name,
        description,
        is_system
    )
    VALUES (
        p_server_id,
        'Moderator',
        'Manages players and reviews join requests.',
        true
    )
    RETURNING id INTO v_moderator_id;

    INSERT INTO public.server_roles (
        server_id,
        name,
        description,
        is_system
    )
    VALUES (
        p_server_id,
        'Finance',
        'Manages financial records and views payment information.',
        true
    )
    RETURNING id INTO v_finance_id;


    -- Admin: every permission that can be assigned to staff.
    INSERT INTO public.server_role_permissions (
        server_id,
        role_id,
        permission_key
    )
    SELECT
        p_server_id,
        v_admin_id,
        permission_key
    FROM public.server_permission_catalog
    WHERE is_assignable_to_staff = true;


    -- Moderator: player operations and join-request review.
    INSERT INTO public.server_role_permissions (
        server_id,
        role_id,
        permission_key
    )
    SELECT
        p_server_id,
        v_moderator_id,
        permission_key
    FROM public.server_permission_catalog
    WHERE permission_key = ANY (
        ARRAY[
            'players.view',
            'players.create',
            'players.update',
            'membership.view',
            'payments.view',
            'join_requests.view',
            'join_requests.approve',
            'join_requests.reject',
            'reports.view',
            'server.settings.view',
            'staff.view'
        ]::text[]
    );


    -- Finance: financial records and payment visibility.
    INSERT INTO public.server_role_permissions (
        server_id,
        role_id,
        permission_key
    )
    SELECT
        p_server_id,
        v_finance_id,
        permission_key
    FROM public.server_permission_catalog
    WHERE permission_key = ANY (
        ARRAY[
            'payments.view',
            'income.view',
            'income.manage',
            'expenses.view',
            'expenses.manage',
            'reports.view'
        ]::text[]
    );
END;
$$;

REVOKE ALL
ON FUNCTION public.seed_server_default_roles(uuid)
FROM PUBLIC, anon, authenticated;


-- 7. Seed existing servers
DO $$
DECLARE
    v_server record;
BEGIN
    FOR v_server IN
        SELECT id
        FROM public.servers
    LOOP
        PERFORM public.seed_server_default_roles(v_server.id);
    END LOOP;
END;
$$;


-- 8. Assign existing staff memberships the conservative Moderator role
UPDATE public.server_memberships AS membership
SET role_id = role.id
FROM public.server_roles AS role
WHERE role.server_id = membership.server_id
  AND lower(role.name) = 'moderator'
  AND membership.membership_kind = 'staff';


-- 9. Enforce role assignment consistency
ALTER TABLE public.server_memberships
ADD CONSTRAINT server_memberships_role_fkey
FOREIGN KEY (server_id, role_id)
REFERENCES public.server_roles(server_id, id)
ON DELETE RESTRICT;

ALTER TABLE public.server_memberships
ADD CONSTRAINT server_memberships_role_kind_check
CHECK (
    (
        membership_kind = 'staff'
        AND role_id IS NOT NULL
    )
    OR
    (
        membership_kind <> 'staff'
        AND role_id IS NULL
    )
);

CREATE INDEX server_memberships_server_role_idx
ON public.server_memberships (server_id, role_id)
WHERE role_id IS NOT NULL;


-- 10. Automatically seed default roles for newly created servers
CREATE OR REPLACE FUNCTION public.handle_server_default_roles()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    PERFORM public.seed_server_default_roles(NEW.id);
    RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION public.handle_server_default_roles()
FROM PUBLIC, anon, authenticated;

CREATE TRIGGER servers_seed_default_roles
AFTER INSERT ON public.servers
FOR EACH ROW
EXECUTE FUNCTION public.handle_server_default_roles();
