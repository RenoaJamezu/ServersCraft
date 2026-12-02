
BEGIN;

-- 1. Extend the notification type constraint.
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
            'staff_invitation_cancelled',
            'staff_role_changed',
            'staff_access_removed'
        ]::text[]
    )
);


-- 2. Update invitation response handling.
-- The original invitation notification is updated instead of leaving
-- actionable Accept/Reject buttons visible after a response.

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
    v_notification_type text;
    v_notification_title text;
    v_notification_message text;
    v_response text;
    v_notification_count integer;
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

        v_response := 'accepted';
        v_notification_type := 'staff_invitation_accepted';
        v_notification_title := 'Staff invitation accepted';
        v_notification_message :=
            'You accepted the invitation to join '
            || v_server_name
            || ' as '
            || v_role_name
            || '.';

    ELSE
        UPDATE public.server_staff_invitations
        SET
            status = 'rejected',
            responded_at = now(),
            updated_at = now()
        WHERE id = p_invitation_id;

        v_response := 'rejected';
        v_notification_type := 'staff_invitation_rejected';
        v_notification_title := 'Staff invitation declined';
        v_notification_message :=
            'You declined the invitation to join '
            || v_server_name
            || ' as '
            || v_role_name
            || '.';
    END IF;

    -- Update the original invitation notification.
    UPDATE public.notifications
    SET
        notification_type = v_notification_type,
        title = v_notification_title,
        message = v_notification_message
    WHERE recipient_user_id = v_actor_id
      AND server_id = v_invitation.server_id
      AND related_id = p_invitation_id
      AND notification_type = 'staff_invitation';

    GET DIAGNOSTICS v_notification_count = ROW_COUNT;

    -- Fallback in case the original notification no longer exists.
    IF v_notification_count = 0 THEN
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
            v_actor_id,
            v_invitation.server_id,
            v_notification_type,
            v_notification_title,
            v_notification_message,
            '/',
            p_invitation_id
        );
    END IF;

    -- Notify the server owner of the response.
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
        v_notification_type,
        CASE
            WHEN p_accept THEN 'Staff invitation accepted'
            ELSE 'Staff invitation declined'
        END,
        'The invitation to join '
            || v_server_name
            || ' as '
            || v_role_name
            || CASE
                WHEN p_accept THEN ' was accepted.'
                ELSE ' was declined.'
            END,
        '/servers/' || v_invitation.server_id::text || '/staff',
        p_invitation_id
    );

    RETURN v_response;
END;
$function$;


-- 3. Update invitation cancellation handling.
-- Update the original notification so the recipient sees that
-- the invitation is no longer actionable.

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
    v_notification_count integer;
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

    UPDATE public.notifications
    SET
        notification_type = 'staff_invitation_cancelled',
        title = 'Staff invitation cancelled',
        message = 'Your invitation to join '
            || COALESCE(v_server_name, 'a server')
            || ' is no longer available.'
    WHERE recipient_user_id = v_invitation.invited_user_id
      AND server_id = v_invitation.server_id
      AND related_id = p_invitation_id
      AND notification_type = 'staff_invitation';

    GET DIAGNOSTICS v_notification_count = ROW_COUNT;

    -- Fallback if the original notification is missing.
    IF v_notification_count = 0 THEN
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
    END IF;

    RETURN true;
END;
$function$;


-- 4. Notify staff members when their role changes.

CREATE OR REPLACE FUNCTION public.change_server_staff_role(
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
    v_assignment_id uuid;
    v_old_role_id uuid;
    v_old_role_name text;
    v_new_role_name text;
    v_server_name text;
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

    SELECT role.name
    INTO v_new_role_name
    FROM public.server_roles AS role
    WHERE role.id = p_role_id
      AND role.server_id = p_server_id;

    IF v_new_role_name IS NULL THEN
        RAISE EXCEPTION 'Invalid role for this server';
    END IF;

    -- Lock the assignment and capture its previous role.
    SELECT
        assignment.id,
        assignment.role_id,
        role.name
    INTO
        v_assignment_id,
        v_old_role_id,
        v_old_role_name
    FROM public.server_staff_assignments AS assignment
    JOIN public.server_roles AS role
      ON role.id = assignment.role_id
     AND role.server_id = assignment.server_id
    WHERE assignment.server_id = p_server_id
      AND assignment.user_id = p_user_id
    FOR UPDATE OF assignment;

    IF v_assignment_id IS NULL THEN
        RAISE EXCEPTION 'Staff assignment not found';
    END IF;

    UPDATE public.server_staff_assignments AS assignment
    SET
        role_id = p_role_id,
        assigned_by = v_actor_id
    WHERE assignment.id = v_assignment_id;

    -- Avoid sending a misleading notification when the role is unchanged.
    IF v_old_role_id <> p_role_id THEN
        SELECT server.name
        INTO v_server_name
        FROM public.servers AS server
        WHERE server.id = p_server_id;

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
            'staff_role_changed',
            'Your staff role has changed',
            'Your role in '
                || COALESCE(v_server_name, 'a server')
                || ' has changed from '
                || v_old_role_name
                || ' to '
                || v_new_role_name
                || '.',
            '/',
            v_assignment_id
        );
    END IF;

    RETURN v_assignment_id;
END;
$function$;


-- 5. Notify staff members when their assignment is removed.
-- This only removes the staff assignment, not their player membership.

CREATE OR REPLACE FUNCTION public.remove_server_staff(
    p_server_id uuid,
    p_user_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_actor_id uuid := auth.uid();
    v_assignment_id uuid;
    v_server_name text;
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

    -- Lock and capture the assignment before deleting it.
    SELECT assignment.id
    INTO v_assignment_id
    FROM public.server_staff_assignments AS assignment
    WHERE assignment.server_id = p_server_id
      AND assignment.user_id = p_user_id
    FOR UPDATE;

    IF v_assignment_id IS NULL THEN
        RAISE EXCEPTION 'Staff assignment not found';
    END IF;

    SELECT server.name
    INTO v_server_name
    FROM public.servers AS server
    WHERE server.id = p_server_id;

    DELETE FROM public.server_staff_assignments AS assignment
    WHERE assignment.id = v_assignment_id;

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;

    IF v_deleted_count = 0 THEN
        RAISE EXCEPTION 'Staff assignment not found';
    END IF;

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
        'staff_access_removed',
        'Staff access removed',
        'Your staff access to '
            || COALESCE(v_server_name, 'a server')
            || ' has been removed by the server owner.',
        '/',
        v_assignment_id
    );

    RETURN true;
END;
$function$;

COMMIT;
