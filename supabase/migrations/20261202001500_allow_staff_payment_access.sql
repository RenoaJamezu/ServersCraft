
BEGIN;

-- =========================================================
-- 1. Allow authorized staff to read payment records.
-- Preserve access for players viewing their own payments.
-- =========================================================

DROP POLICY IF EXISTS server_payments_select_owner_or_player
ON public.server_payments;

CREATE POLICY server_payments_select_owner_or_player
ON public.server_payments
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'payments.view')
  OR EXISTS (
    SELECT 1
    FROM public.players AS p
    WHERE p.id = server_payments.player_id
      AND p.server_id = server_payments.server_id
      AND p.user_id = (SELECT auth.uid())
  )
);

-- =========================================================
-- 2. Allow payment viewers to see the player information
-- needed to identify payment records.
-- This does not grant player write access.
-- =========================================================

CREATE POLICY players_select_staff_payment_context
ON public.players
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'players.view')
  OR public.has_server_permission(server_id, 'payments.view')
);

-- =========================================================
-- 3. Approve payments only with payments.approve.
-- Preserve existing membership and payment logic.
-- =========================================================

CREATE OR REPLACE FUNCTION public.approve_server_payment(
  p_payment_id uuid
)
RETURNS date
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_payment public.server_payments%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_server_status text;
  v_base_date date;
  v_new_paid_through date;
BEGIN
  IF v_user_id IS NULL THEN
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

  IF NOT public.has_server_permission(
    v_payment.server_id,
    'payments.approve'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to approve payments';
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

  IF v_player.status <> 'active' THEN
    RAISE EXCEPTION 'Inactive or banned players cannot be approved';
  END IF;

  SELECT status
  INTO v_server_status
  FROM public.servers
  WHERE id = v_payment.server_id;

  IF v_server_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'Server is not active';
  END IF;

  IF v_player.paid_through IS NULL
    OR v_player.paid_through <= CURRENT_DATE
  THEN
    v_base_date := CURRENT_DATE;
  ELSE
    v_base_date := v_player.paid_through;
  END IF;

  v_new_paid_through :=
    (
      v_base_date
      + make_interval(months => v_payment.months_purchased)
    )::date;

  UPDATE public.server_payments
  SET
    status = 'approved',
    reviewed_by = v_user_id,
    reviewed_at = now()
  WHERE id = v_payment.id;

  UPDATE public.players
  SET
    payment_status = 'paid',
    game_access_status = 'granted',
    membership_started_at =
      CASE
        WHEN paid_through IS NULL OR paid_through <= CURRENT_DATE
          THEN CURRENT_DATE
        ELSE COALESCE(membership_started_at, CURRENT_DATE)
      END,
    paid_through = v_new_paid_through
  WHERE id = v_player.id;

  RETURN v_new_paid_through;
END;
$function$;

-- =========================================================
-- 4. Reject payments only with payments.reject.
-- Preserve existing rejection and membership logic.
-- =========================================================

CREATE OR REPLACE FUNCTION public.reject_server_payment(
  p_payment_id uuid,
  p_rejection_reason text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_payment public.server_payments%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_reason text := btrim(p_rejection_reason);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF v_reason IS NULL OR v_reason = '' THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  IF char_length(v_reason) > 500 THEN
    RAISE EXCEPTION 'Rejection reason must not exceed 500 characters';
  END IF;

  SELECT *
  INTO v_payment
  FROM public.server_payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  IF NOT public.has_server_permission(
    v_payment.server_id,
    'payments.reject'
  ) THEN
    RAISE EXCEPTION 'You do not have permission to reject payments';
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
    rejection_reason = v_reason,
    reviewed_by = v_user_id,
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
