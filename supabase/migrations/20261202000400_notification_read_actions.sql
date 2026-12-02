
BEGIN;

-- Clients must not update notification rows directly.
REVOKE UPDATE (read_at)
ON TABLE public.notifications
FROM PUBLIC, anon, authenticated;

-- =========================================================
-- MARK ONE NOTIFICATION AS READ
-- =========================================================

CREATE OR REPLACE FUNCTION public.mark_notification_read(
  p_notification_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.notifications
  SET read_at = COALESCE(read_at, now())
  WHERE id = p_notification_id
    AND recipient_user_id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.mark_notification_read(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.mark_notification_read(uuid)
TO authenticated;

-- =========================================================
-- MARK ALL NOTIFICATIONS AS READ
-- =========================================================

CREATE OR REPLACE FUNCTION public.mark_all_notifications_read()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.notifications
  SET read_at = now()
  WHERE recipient_user_id = auth.uid()
    AND read_at IS NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_all_notifications_read()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.mark_all_notifications_read()
TO authenticated;

COMMIT;
