
BEGIN;

-- =========================================================
-- 1. NOTIFICATIONS TABLE
-- =========================================================

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  recipient_user_id uuid NOT NULL
    REFERENCES public.profiles(id) ON DELETE CASCADE,

  server_id uuid NOT NULL
    REFERENCES public.servers(id) ON DELETE CASCADE,

  notification_type text NOT NULL
    CHECK (
      notification_type IN (
        'join_request_received',
        'join_request_approved',
        'join_request_rejected',
        'payment_submitted',
        'payment_approved',
        'payment_rejected'
      )
    ),

  title text NOT NULL,
  message text NOT NULL,
  action_url text NOT NULL,

  related_id uuid,

  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,

  CONSTRAINT notifications_title_length_check
    CHECK (char_length(title) BETWEEN 1 AND 150),

  CONSTRAINT notifications_message_length_check
    CHECK (char_length(message) BETWEEN 1 AND 500),

  CONSTRAINT notifications_action_url_length_check
    CHECK (char_length(action_url) BETWEEN 1 AND 500)
);

CREATE INDEX notifications_recipient_created_idx
  ON public.notifications(recipient_user_id, created_at DESC);

CREATE INDEX notifications_unread_idx
  ON public.notifications(recipient_user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE INDEX notifications_server_idx
  ON public.notifications(server_id, created_at DESC);

-- =========================================================
-- 2. ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.notifications
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.notifications TO authenticated;
GRANT UPDATE (read_at) ON public.notifications TO authenticated;

CREATE POLICY notifications_select_own
ON public.notifications
FOR SELECT
TO authenticated
USING (
  recipient_user_id = (SELECT auth.uid())
);

CREATE POLICY notifications_update_own
ON public.notifications
FOR UPDATE
TO authenticated
USING (
  recipient_user_id = (SELECT auth.uid())
)
WITH CHECK (
  recipient_user_id = (SELECT auth.uid())
);

-- No direct INSERT or DELETE permissions.
-- Notifications are created by database triggers.

-- =========================================================
-- 3. JOIN REQUEST NOTIFICATION TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.handle_join_request_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN

    SELECT owner_user_id
    INTO v_owner_id
    FROM public.servers
    WHERE id = NEW.server_id;

    IF v_owner_id IS NOT NULL THEN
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
        NEW.server_id,
        'join_request_received',
        'New join request',
        'Someone has applied to join your server.',
        '/servers/' || NEW.server_id::text || '/join-requests',
        NEW.id
      );
    END IF;

    RETURN NEW;
  END IF;

  -- Notify the applicant when the owner makes a decision.
  IF OLD.status IS DISTINCT FROM NEW.status
    AND NEW.status IN ('approved', 'rejected')
  THEN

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
      NEW.user_id,
      NEW.server_id,
      CASE
        WHEN NEW.status = 'approved'
          THEN 'join_request_approved'
        ELSE 'join_request_rejected'
      END,
      CASE
        WHEN NEW.status = 'approved'
          THEN 'Join request approved'
        ELSE 'Join request rejected'
      END,
      CASE
        WHEN NEW.status = 'approved'
          THEN 'Your application has been approved. Welcome to the server!'
        ELSE 'Your application to join this server was rejected.'
      END,
      CASE
        WHEN NEW.status = 'approved'
          THEN '/servers/' || NEW.server_id::text
        ELSE '/discover'
      END,
      NEW.id
    );

  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_join_request_notification()
  FROM PUBLIC, anon, authenticated;

CREATE TRIGGER server_join_request_notification_insert
AFTER INSERT ON public.server_join_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_join_request_notification();

CREATE TRIGGER server_join_request_notification_update
AFTER UPDATE OF status ON public.server_join_requests
FOR EACH ROW
EXECUTE FUNCTION public.handle_join_request_notification();

-- =========================================================
-- 4. PAYMENT NOTIFICATION TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.handle_server_payment_notification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid;
  v_player_user_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN

    SELECT owner_user_id
    INTO v_owner_id
    FROM public.servers
    WHERE id = NEW.server_id;

    IF v_owner_id IS NOT NULL THEN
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
        NEW.server_id,
        'payment_submitted',
        'New payment submission',
        'A player submitted a payment for your review.',
        '/servers/' || NEW.server_id::text || '/payments',
        NEW.id
      );
    END IF;

    RETURN NEW;
  END IF;

  -- Notify the player when payment is approved or rejected.
  IF OLD.status IS DISTINCT FROM NEW.status
    AND NEW.status IN ('approved', 'rejected')
  THEN

    SELECT user_id
    INTO v_player_user_id
    FROM public.players
    WHERE id = NEW.player_id
      AND server_id = NEW.server_id;

    IF v_player_user_id IS NOT NULL THEN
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
        v_player_user_id,
        NEW.server_id,
        CASE
          WHEN NEW.status = 'approved'
            THEN 'payment_approved'
          ELSE 'payment_rejected'
        END,
        CASE
          WHEN NEW.status = 'approved'
            THEN 'Payment approved'
          ELSE 'Payment rejected'
        END,
        CASE
          WHEN NEW.status = 'approved'
            THEN 'Your payment has been approved. Your membership has been updated.'
          ELSE 'Your payment was rejected. Please contact the server owner if you need assistance.'
        END,
        '/servers/' || NEW.server_id::text || '/membership',
        NEW.id
      );
    END IF;

  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_server_payment_notification()
  FROM PUBLIC, anon, authenticated;

CREATE TRIGGER server_payment_notification_insert
AFTER INSERT ON public.server_payments
FOR EACH ROW
EXECUTE FUNCTION public.handle_server_payment_notification();

CREATE TRIGGER server_payment_notification_update
AFTER UPDATE OF status ON public.server_payments
FOR EACH ROW
EXECUTE FUNCTION public.handle_server_payment_notification();

-- =========================================================
-- 5. ENABLE REALTIME FOR NOTIFICATIONS
-- =========================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'notifications'
  ) THEN
    ALTER PUBLICATION supabase_realtime
      ADD TABLE public.notifications;
  END IF;
END;
$$;

COMMIT;
