
-- ============================================================
-- Server staff invitations
-- ============================================================

CREATE TABLE public.server_staff_invitations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    server_id uuid NOT NULL,
    invited_user_id uuid NOT NULL,
    role_id uuid NOT NULL,
    invited_by uuid,
    status text NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL DEFAULT now(),
    responded_at timestamptz,
    updated_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT server_staff_invitations_status_check
        CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),

    CONSTRAINT server_staff_invitations_server_fkey
        FOREIGN KEY (server_id)
        REFERENCES public.servers(id)
        ON DELETE CASCADE,

    CONSTRAINT server_staff_invitations_user_fkey
        FOREIGN KEY (invited_user_id)
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,

    CONSTRAINT server_staff_invitations_invited_by_fkey
        FOREIGN KEY (invited_by)
        REFERENCES public.profiles(id)
        ON DELETE SET NULL,

    CONSTRAINT server_staff_invitations_role_fkey
        FOREIGN KEY (server_id, role_id)
        REFERENCES public.server_roles(server_id, id)
        ON DELETE RESTRICT
);

-- Prevent multiple pending invitations to the same account
-- for the same server.
CREATE UNIQUE INDEX server_staff_invitations_one_pending_idx
ON public.server_staff_invitations(server_id, invited_user_id)
WHERE status = 'pending';

CREATE INDEX server_staff_invitations_user_status_idx
ON public.server_staff_invitations(invited_user_id, status);

CREATE INDEX server_staff_invitations_server_status_idx
ON public.server_staff_invitations(server_id, status);

-- Invitations are accessed through SECURITY DEFINER RPCs.
ALTER TABLE public.server_staff_invitations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.server_staff_invitations
FROM anon, authenticated;


-- ============================================================
-- Extend notification types
-- ============================================================

ALTER TABLE public.notifications
DROP CONSTRAINT notifications_notification_type_check;

ALTER TABLE public.notifications
ADD CONSTRAINT notifications_notification_type_check
CHECK (
    notification_type = ANY (
        ARRAY[
            'join_request_received',
            'join_request_approved',
            'join_request_rejected',
            'payment_submitted',
            'payment_approved',
            'payment_rejected',
            'staff_invitation',
            'staff_invitation_accepted',
            'staff_invitation_rejected',
            'staff_invitation_cancelled'
        ]::text[]
    )
);


-- ============================================================
-- Create staff invitation
-- Owner only
-- ============================================================

CREATE OR REPLACE FUNCTION public.create_server_staff_invitation(
    p_server_id uuid,
    p_user_id uuid,
    p_role_id uuid
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_server_name text;
    v_owner_id uuid;
    v_role_name text;
    v_invitation_id uuid;
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_server_owner(p_server_id) THEN
        RAISE EXCEPTION 'Only the server owner can invite staff';
    END IF;

    IF p_user_id IS NULL OR p_role_id IS NULL THEN
        RAISE EXCEPTION 'User and role are required';
    END IF;

    IF p_user_id = v_actor_id THEN
        RAISE EXCEPTION 'The server owner already has full access';
    END IF;

    SELECT
        server.name,
        server.owner_user_id
    INTO
        v_server_name,
        v_owner_id
    FROM public.servers AS server
    WHERE server.id = p_server_id
      AND server.status <> 'deleted';

    IF v_server_name IS NULL THEN
        RAISE EXCEPTION 'Server not found';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles AS profile
        WHERE profile.id = p_user_id
    ) THEN
        RAISE EXCEPTION 'ServersCraft account not found';
    END IF;

    SELECT role.name
    INTO v_role_name
    FROM public.server_roles AS role
    WHERE role.id = p_role_id
      AND role.server_id = p_server_id;

    IF v_role_name IS NULL THEN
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

    INSERT INTO public.server_staff_invitations (
        server_id,
        invited_user_id,
        role_id,
        invited_by
    )
    VALUES (
        p_server_id,
        p_user_id,
        p_role_id,
        v_actor_id
    )
    RETURNING id INTO v_invitation_id;

    INSERT INTO public.notifications (
        recipient_user_id,
        server_id,
        notification_type,
        title,
        message,
        action_url,
        related_id
    )
    VALUES (
        p_user_id,
        p_server_id,
        'staff_invitation',
        'Staff invitation',
        'You have been invited to join '
            || v_server_name
            || ' as '
            || v_role_name
            || '. Accept or reject this invitation.',
        '/',
        v_invitation_id
    );

    RETURN v_invitation_id;
END;
$function$;


-- ============================================================
-- Respond to staff invitation
-- Only the invited account can respond.
-- ============================================================

CREATE OR REPLACE FUNCTION public.respond_server_staff_invitation(
    p_invitation_id uuid,
    p_accept boolean
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_invitation public.server_staff_invitations%ROWTYPE;
    v_server_name text;
    v_owner_id uuid;
    v_role_name text;
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_invitation_id IS NULL OR p_accept IS NULL THEN
        RAISE EXCEPTION 'Invitation and response are required';
    END IF;

    SELECT *
    INTO v_invitation
    FROM public.server_staff_invitations AS invitation
    WHERE invitation.id = p_invitation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitation not found';
    END IF;

    IF v_invitation.invited_user_id <> v_actor_id THEN
        RAISE EXCEPTION 'You cannot respond to this invitation';
    END IF;

    IF v_invitation.status <> 'pending' THEN
        RAISE EXCEPTION 'This invitation is no longer pending';
    END IF;

    SELECT
        server.name,
        server.owner_user_id
    INTO
        v_server_name,
        v_owner_id
    FROM public.servers AS server
    WHERE server.id = v_invitation.server_id
      AND server.status <> 'deleted';

    IF v_server_name IS NULL THEN
        RAISE EXCEPTION 'Server is no longer available';
    END IF;

    SELECT role.name
    INTO v_role_name
    FROM public.server_roles AS role
    WHERE role.id = v_invitation.role_id
      AND role.server_id = v_invitation.server_id;

    IF v_role_name IS NULL THEN
        RAISE EXCEPTION 'The invited role is no longer available';
    END IF;

    IF p_accept THEN

        IF EXISTS (
            SELECT 1
            FROM public.server_staff_assignments AS assignment
            WHERE assignment.server_id = v_invitation.server_id
              AND assignment.user_id = v_actor_id
        ) THEN
            RAISE EXCEPTION 'You are already a staff member';
        END IF;

        INSERT INTO public.server_staff_assignments (
            server_id,
            user_id,
            role_id,
            assigned_by
        )
        VALUES (
            v_invitation.server_id,
            v_actor_id,
            v_invitation.role_id,
            v_invitation.invited_by
        );

        UPDATE public.server_staff_invitations
        SET
            status = 'accepted',
            responded_at = now(),
            updated_at = now()
        WHERE id = p_invitation_id;

        INSERT INTO public.notifications (
            recipient_user_id,
            server_id,
            notification_type,
            title,
            message,
            action_url,
            related_id
        )
        VALUES (
            v_owner_id,
            v_invitation.server_id,
            'staff_invitation_accepted',
            'Staff invitation accepted',
            'The invitation to '
                || 'join '
                || v_server_name
                || ' as '
                || v_role_name
                || ' was accepted.',
            '/servers/' || v_invitation.server_id::text || '/staff',
            p_invitation_id
        );

        RETURN 'accepted';

    ELSE

        UPDATE public.server_staff_invitations
        SET
            status = 'rejected',
            responded_at = now(),
            updated_at = now()
        WHERE id = p_invitation_id;

        INSERT INTO public.notifications (
            recipient_user_id,
            server_id,
            notification_type,
            title,
            message,
            action_url,
            related_id
        )
        VALUES (
            v_owner_id,
            v_invitation.server_id,
            'staff_invitation_rejected',
            'Staff invitation declined',
            'The invitation to '
                || 'join '
                || v_server_name
                || ' as '
                || v_role_name
                || ' was declined.',
            '/servers/' || v_invitation.server_id::text || '/staff',
            p_invitation_id
        );

        RETURN 'rejected';

    END IF;
END;
$function$;


-- ============================================================
-- Cancel pending invitation
-- Owner only
-- ============================================================

CREATE OR REPLACE FUNCTION public.cancel_server_staff_invitation(
    p_invitation_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_invitation public.server_staff_invitations%ROWTYPE;
    v_server_name text;
BEGIN
    IF v_actor_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    SELECT *
    INTO v_invitation
    FROM public.server_staff_invitations AS invitation
    WHERE invitation.id = p_invitation_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitation not found';
    END IF;

    IF NOT public.is_server_owner(v_invitation.server_id) THEN
        RAISE EXCEPTION 'Only the server owner can cancel invitations';
    END IF;

    IF v_invitation.status <> 'pending' THEN
        RAISE EXCEPTION 'This invitation is no longer pending';
    END IF;

    SELECT server.name
    INTO v_server_name
    FROM public.servers AS server
    WHERE server.id = v_invitation.server_id;

    UPDATE public.server_staff_invitations
    SET
        status = 'cancelled',
        responded_at = now(),
        updated_at = now()
    WHERE id = p_invitation_id;

    INSERT INTO public.notifications (
        recipient_user_id,
        server_id,
        notification_type,
        title,
        message,
        action_url,
        related_id
    )
    VALUES (
        v_invitation.invited_user_id,
        v_invitation.server_id,
        'staff_invitation_cancelled',
        'Staff invitation cancelled',
        'Your invitation to join '
            || COALESCE(v_server_name, 'a server')
            || ' is no longer available.',
        '/',
        p_invitation_id
    );

    RETURN true;
END;
$function$;


-- ============================================================
-- List pending invitations
-- Owner only
-- ============================================================

CREATE OR REPLACE FUNCTION public.list_server_staff_invitations(
    p_server_id uuid
)
RETURNS TABLE (
    invitation_id uuid,
    invited_user_id uuid,
    username text,
    role_id uuid,
    role_name text,
    invited_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF NOT public.is_server_owner(p_server_id) THEN
        RAISE EXCEPTION 'Only the server owner can view pending invitations';
    END IF;

    RETURN QUERY
    SELECT
        invitation.id,
        invitation.invited_user_id,
        profile.username,
        invitation.role_id,
        role.name,
        invitation.created_at
    FROM public.server_staff_invitations AS invitation
    JOIN public.profiles AS profile
      ON profile.id = invitation.invited_user_id
    JOIN public.server_roles AS role
      ON role.id = invitation.role_id
     AND role.server_id = invitation.server_id
    WHERE invitation.server_id = p_server_id
      AND invitation.status = 'pending'
    ORDER BY invitation.created_at DESC;
END;
$function$;


-- ============================================================
-- RPC permissions
-- ============================================================

REVOKE ALL ON FUNCTION public.create_server_staff_invitation(uuid, uuid, uuid)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.respond_server_staff_invitation(uuid, boolean)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.cancel_server_staff_invitation(uuid)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION public.list_server_staff_invitations(uuid)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.create_server_staff_invitation(uuid, uuid, uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.respond_server_staff_invitation(uuid, boolean)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.cancel_server_staff_invitation(uuid)
TO authenticated;

GRANT EXECUTE ON FUNCTION public.list_server_staff_invitations(uuid)
TO authenticated;
