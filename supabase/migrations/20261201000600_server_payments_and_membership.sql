
BEGIN;

-- =========================================================
-- 1. PLAYER MEMBERSHIP COVERAGE
-- =========================================================

ALTER TABLE public.players
  ADD COLUMN membership_started_at date,
  ADD COLUMN paid_through date;

-- Existing players remain unpaid until an approved payment
-- establishes their membership coverage.

-- =========================================================
-- 2. SERVER PAYMENTS
-- =========================================================

CREATE TABLE public.server_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  server_id uuid NOT NULL,
  player_id uuid NOT NULL,

  amount numeric(12,2) NOT NULL,
  monthly_fee_snapshot numeric(12,2) NOT NULL,
  months_purchased integer NOT NULL,

  payment_method text NOT NULL,
  payment_reference text,

  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),

  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT server_payments_player_fk
    FOREIGN KEY (server_id, player_id)
    REFERENCES public.players(server_id, id)
    ON DELETE RESTRICT,

  CONSTRAINT server_payments_amount_check
    CHECK (amount > 0),

  CONSTRAINT server_payments_fee_check
    CHECK (monthly_fee_snapshot > 0),

  CONSTRAINT server_payments_months_check
    CHECK (months_purchased BETWEEN 1 AND 120),

  CONSTRAINT server_payments_method_check
    CHECK (
      payment_method = btrim(payment_method)
      AND char_length(payment_method) BETWEEN 1 AND 50
    ),

  CONSTRAINT server_payments_reference_check
    CHECK (
      payment_reference IS NULL
      OR char_length(payment_reference) <= 200
    ),

  CONSTRAINT server_payments_review_check
    CHECK (
      (status = 'pending' AND reviewed_at IS NULL)
      OR
      (status <> 'pending' AND reviewed_at IS NOT NULL)
    )
);

CREATE INDEX server_payments_server_created_idx
  ON public.server_payments(server_id, created_at DESC);

CREATE INDEX server_payments_player_created_idx
  ON public.server_payments(player_id, created_at DESC);

CREATE INDEX server_payments_pending_idx
  ON public.server_payments(server_id, created_at DESC)
  WHERE status = 'pending';

CREATE UNIQUE INDEX server_payments_one_pending_per_player_idx
  ON public.server_payments(player_id)
  WHERE status = 'pending';

-- =========================================================
-- 3. UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION public.set_server_payment_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER server_payments_set_updated_at
BEFORE UPDATE ON public.server_payments
FOR EACH ROW
EXECUTE FUNCTION public.set_server_payment_updated_at();

-- =========================================================
-- 4. ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE public.server_payments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.server_payments
  FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.server_payments TO authenticated;

CREATE POLICY server_payments_select_owner_or_player
ON public.server_payments
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.players p
    WHERE p.id = server_payments.player_id
      AND p.server_id = server_payments.server_id
      AND (
        p.user_id = (SELECT auth.uid())
        OR public.is_server_owner(p.server_id)
      )
  )
);

-- Players can read their own linked player record.
CREATE POLICY players_select_linked_user
ON public.players
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
);

-- =========================================================
-- 5. SUBMIT PAYMENT
-- =========================================================

CREATE OR REPLACE FUNCTION public.submit_server_payment(
  p_player_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_payment_reference text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_player public.players%ROWTYPE;
  v_fee numeric(12,2);
  v_months integer;
  v_payment_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  IF p_payment_method IS NULL
    OR p_payment_method <> btrim(p_payment_method)
    OR char_length(p_payment_method) NOT BETWEEN 1 AND 50
  THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  IF p_payment_reference IS NOT NULL
    AND char_length(p_payment_reference) > 200
  THEN
    RAISE EXCEPTION 'Payment reference is too long';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
    AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player record not found';
  END IF;

  IF v_player.status <> 'active' THEN
    RAISE EXCEPTION 'Inactive or banned players cannot submit payments';
  END IF;

  SELECT s.monthly_fee
  INTO v_fee
  FROM public.servers s
  WHERE s.id = v_player.server_id
    AND s.status = 'active'
    AND s.payment_enabled = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payments are unavailable for this server';
  END IF;

  IF v_fee <= 0 THEN
    RAISE EXCEPTION 'This server does not have a payable membership fee';
  END IF;

  IF mod(p_amount, v_fee) <> 0 THEN
    RAISE EXCEPTION
      'Payment must be an exact multiple of the current monthly fee';
  END IF;

  v_months := (p_amount / v_fee)::integer;

  IF v_months NOT BETWEEN 1 AND 120 THEN
    RAISE EXCEPTION 'Payment must cover between 1 and 120 months';
  END IF;

  INSERT INTO public.server_payments (
    server_id,
    player_id,
    amount,
    monthly_fee_snapshot,
    months_purchased,
    payment_method,
    payment_reference
  )
  VALUES (
    v_player.server_id,
    v_player.id,
    p_amount,
    v_fee,
    v_months,
    btrim(p_payment_method),
    NULLIF(btrim(p_payment_reference), '')
  )
  RETURNING id INTO v_payment_id;

  UPDATE public.players
  SET payment_status = 'pending'
  WHERE id = v_player.id;

  RETURN v_payment_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_server_payment(
  uuid, numeric, text, text
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.submit_server_payment(
  uuid, numeric, text, text
) TO authenticated;

-- =========================================================
-- 6. APPROVE PAYMENT
-- Extends coverage but NEVER grants game access.
-- =========================================================

CREATE OR REPLACE FUNCTION public.approve_server_payment(
  p_payment_id uuid
)
RETURNS date
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_owner_id uuid := auth.uid();
  v_payment public.server_payments%ROWTYPE;
  v_player public.players%ROWTYPE;
  v_server_status text;
  v_base_date date;
  v_new_paid_through date;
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
    RAISE EXCEPTION 'Only the server owner can approve payments';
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

  -- Preserve early renewal coverage.
  -- Expired memberships restart from today.
  IF v_player.paid_through IS NULL
    OR v_player.paid_through < CURRENT_DATE
  THEN
    v_base_date := CURRENT_DATE;
  ELSE
    v_base_date := v_player.paid_through;
  END IF;

  v_new_paid_through :=
    (v_base_date + make_interval(months => v_payment.months_purchased))::date;

  UPDATE public.server_payments
  SET
    status = 'approved',
    reviewed_by = v_owner_id,
    reviewed_at = now()
  WHERE id = v_payment.id;

  UPDATE public.players
  SET
    payment_status = 'paid',
    membership_started_at =
      CASE
        WHEN paid_through IS NULL OR paid_through < CURRENT_DATE
          THEN CURRENT_DATE
        ELSE COALESCE(membership_started_at, CURRENT_DATE)
      END,
    paid_through = v_new_paid_through
  WHERE id = v_player.id;

  RETURN v_new_paid_through;
END;
$$;

REVOKE ALL ON FUNCTION public.approve_server_payment(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.approve_server_payment(uuid)
  TO authenticated;

-- =========================================================
-- 7. REJECT PAYMENT
-- =========================================================

CREATE OR REPLACE FUNCTION public.reject_server_payment(
  p_payment_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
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
  FOR UPDATE;

  UPDATE public.server_payments
  SET
    status = 'rejected',
    reviewed_by = v_owner_id,
    reviewed_at = now()
  WHERE id = v_payment.id;

  UPDATE public.players
  SET payment_status = 'rejected'
  WHERE id = v_player.id;
END;
$$;

REVOKE ALL ON FUNCTION public.reject_server_payment(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.reject_server_payment(uuid)
  TO authenticated;

-- =========================================================
-- 8. GRANT MINECRAFT ACCESS
-- Owner must have verified membership coverage first.
-- This records the owner's whitelist/access action.
-- =========================================================

CREATE OR REPLACE FUNCTION public.grant_player_game_access(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_player public.players%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.is_server_owner(v_player.server_id) THEN
    RAISE EXCEPTION 'Only the server owner can grant game access';
  END IF;

  IF v_player.status <> 'active'
    OR v_player.paid_through IS NULL
    OR v_player.paid_through < CURRENT_DATE
  THEN
    RAISE EXCEPTION 'Player must have active paid membership';
  END IF;

  UPDATE public.players
  SET game_access_status = 'granted'
  WHERE id = v_player.id;
END;
$$;

REVOKE ALL ON FUNCTION public.grant_player_game_access(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.grant_player_game_access(uuid)
  TO authenticated;

-- =========================================================
-- 9. REVOKE MINECRAFT ACCESS
-- =========================================================

CREATE OR REPLACE FUNCTION public.revoke_player_game_access(
  p_player_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_player public.players%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT *
  INTO v_player
  FROM public.players
  WHERE id = p_player_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Player not found';
  END IF;

  IF NOT public.is_server_owner(v_player.server_id) THEN
    RAISE EXCEPTION 'Only the server owner can revoke game access';
  END IF;

  UPDATE public.players
  SET game_access_status = 'revoked'
  WHERE id = v_player.id;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_player_game_access(uuid)
  FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.revoke_player_game_access(uuid)
  TO authenticated;

COMMIT;
