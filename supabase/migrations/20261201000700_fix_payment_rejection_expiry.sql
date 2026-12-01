
BEGIN;

CREATE OR REPLACE FUNCTION public.reject_server_payment(
  p_payment_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_owner_id uuid := auth.uid();
  v_payment public.server_payments%ROWTYPE;
  v_player public.players%ROWTYPE;
BEGIN
  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_payment
  FROM public.server_payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF NOT public.is_server_owner(v_payment.server_id) THEN
    RAISE EXCEPTION 'Only the server owner can reject payments';
  END IF;

  IF v_payment.status <> 'pending' THEN
    RAISE EXCEPTION 'Payment is no longer pending';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = v_payment.player_id
    AND server_id = v_payment.server_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player record not found';
  END IF;

  UPDATE public.server_payments
  SET
    status = 'rejected',
    reviewed_by = v_owner_id,
    reviewed_at = now()
  WHERE id = v_payment.id;

  UPDATE public.players
  SET payment_status =
    CASE
      WHEN paid_through IS NOT NULL
        AND paid_through > CURRENT_DATE
      THEN 'paid'
      ELSE 'rejected'
    END
  WHERE id = v_player.id;
END;
$function$;

COMMIT;
