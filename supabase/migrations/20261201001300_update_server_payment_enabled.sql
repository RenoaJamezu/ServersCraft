
CREATE OR REPLACE FUNCTION public.update_server_payment_enabled(
  p_server_id uuid,
  p_payment_enabled boolean
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid;
  v_payment_enabled boolean;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF p_server_id IS NULL THEN
    RAISE EXCEPTION 'Server ID is required.';
  END IF;

  IF p_payment_enabled IS NULL THEN
    RAISE EXCEPTION 'Payment setting is required.';
  END IF;

  IF NOT public.is_server_owner(p_server_id) THEN
    RAISE EXCEPTION 'Only the server owner can change payment settings.';
  END IF;

  UPDATE public.servers
  SET payment_enabled = p_payment_enabled
  WHERE id = p_server_id
    AND owner_user_id = v_user_id
  RETURNING payment_enabled INTO v_payment_enabled;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Server not found.';
  END IF;

  RETURN v_payment_enabled;
END;
$$;

REVOKE ALL ON FUNCTION public.update_server_payment_enabled(uuid, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.update_server_payment_enabled(uuid, boolean)
TO authenticated;
