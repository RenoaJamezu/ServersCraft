
BEGIN;

CREATE OR REPLACE FUNCTION public.update_server_monthly_fee(
  p_server_id uuid,
  p_monthly_fee numeric
)
RETURNS numeric
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $$
DECLARE
  v_monthly_fee numeric;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  IF p_server_id IS NULL THEN
    RAISE EXCEPTION 'Server ID is required.';
  END IF;

  IF p_monthly_fee IS NULL
    OR p_monthly_fee < 0
    OR p_monthly_fee > 9999999999.99
    OR p_monthly_fee::text IN ('NaN', 'Infinity', '-Infinity')
    OR p_monthly_fee <> round(p_monthly_fee, 2)
  THEN
    RAISE EXCEPTION 'Monthly fee must be between 0 and 9999999999.99 with at most 2 decimal places.';
  END IF;

  IF NOT public.is_server_owner(p_server_id) THEN
    RAISE EXCEPTION 'Only the server owner can update the monthly fee.';
  END IF;

  UPDATE public.servers
  SET monthly_fee = p_monthly_fee
  WHERE id = p_server_id
  RETURNING monthly_fee INTO v_monthly_fee;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Server not found.';
  END IF;

  RETURN v_monthly_fee;
END;
$$;

REVOKE ALL ON FUNCTION public.update_server_monthly_fee(uuid, numeric)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.update_server_monthly_fee(uuid, numeric)
TO authenticated;

COMMIT;
