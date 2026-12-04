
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

  v_subscription_start date;
  v_subscription_expiry date;
  v_latest_subscription_expiry date;
BEGIN
  -- 1. AUTHENTICATION

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- 2. LOCK AND LOAD PAYMENT

  SELECT *
  INTO v_payment
  FROM public.server_payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found';
  END IF;

  -- 3. VERIFY APPROVAL PERMISSION

  IF NOT public.has_server_permission(
    v_payment.server_id,
    'payments.approve'
  ) THEN
    RAISE EXCEPTION
      'You do not have permission to approve payments';
  END IF;

  -- 4. VERIFY PAYMENT STATUS

  IF v_payment.status <> 'pending' THEN
    RAISE EXCEPTION 'Payment is no longer pending';
  END IF;

  -- 5. LOCK AND LOAD PLAYER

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
    RAISE EXCEPTION
      'Inactive or banned players cannot be approved';
  END IF;

  -- 6. VERIFY SERVER STATUS

  SELECT status
  INTO v_server_status
  FROM public.servers
  WHERE id = v_payment.server_id;

  IF v_server_status IS DISTINCT FROM 'active' THEN
    RAISE EXCEPTION 'Server is not active';
  END IF;

  -- 7. HANDLE LEGACY MONTHLY PAYMENT

  IF v_payment.offer_id IS NULL THEN

    IF v_payment.months_purchased IS NULL
      OR v_payment.months_purchased NOT BETWEEN 1 AND 120
      OR v_payment.monthly_fee_snapshot IS NULL
    THEN
      RAISE EXCEPTION 'Invalid legacy membership payment';
    END IF;

    IF v_player.membership_is_lifetime THEN

      v_new_paid_through := v_player.paid_through;

    ELSE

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
          + make_interval(
              months => v_payment.months_purchased
            )
        )::date;

      UPDATE public.players
      SET
        payment_status = 'paid',
        membership_started_at =
          CASE
            WHEN paid_through IS NULL
              OR paid_through <= CURRENT_DATE
            THEN CURRENT_DATE
            ELSE COALESCE(
              membership_started_at,
              CURRENT_DATE
            )
          END,
        paid_through = v_new_paid_through
      WHERE id = v_player.id;

    END IF;

  -- 8. HANDLE OFFER-BASED PAYMENT

  ELSE

    IF v_payment.offer_type_snapshot IS NULL
      OR v_payment.offer_price_snapshot IS NULL
      OR v_payment.amount <> v_payment.offer_price_snapshot
    THEN
      RAISE EXCEPTION 'Invalid offer payment snapshot';
    END IF;

    -- MEMBERSHIP

    IF v_payment.offer_type_snapshot = 'membership' THEN

      IF v_payment.duration_type_snapshot = 'lifetime' THEN

        UPDATE public.players
        SET
          membership_is_lifetime = true,
          payment_status = 'paid',
          membership_started_at =
            COALESCE(
              membership_started_at,
              CURRENT_DATE
            )
        WHERE id = v_player.id;

        v_new_paid_through := NULL;

      ELSIF v_payment.duration_type_snapshot IN (
        'days',
        'months'
      ) THEN

        IF v_payment.duration_value_snapshot IS NULL
          OR v_payment.duration_value_snapshot <= 0
        THEN
          RAISE EXCEPTION
            'Invalid membership duration snapshot';
        END IF;

        IF v_player.membership_is_lifetime THEN

          v_new_paid_through := v_player.paid_through;

        ELSE

          IF v_player.paid_through IS NULL
            OR v_player.paid_through <= CURRENT_DATE
          THEN
            v_base_date := CURRENT_DATE;
          ELSE
            v_base_date := v_player.paid_through;
          END IF;

          IF v_payment.duration_type_snapshot = 'days' THEN

            v_new_paid_through :=
              v_base_date
              + v_payment.duration_value_snapshot;

          ELSE

            v_new_paid_through :=
              (
                v_base_date
                + make_interval(
                    months =>
                      v_payment.duration_value_snapshot
                  )
              )::date;

          END IF;

          UPDATE public.players
          SET
            payment_status = 'paid',
            membership_started_at =
              CASE
                WHEN paid_through IS NULL
                  OR paid_through <= CURRENT_DATE
                THEN CURRENT_DATE
                ELSE COALESCE(
                  membership_started_at,
                  CURRENT_DATE
                )
              END,
            paid_through = v_new_paid_through
          WHERE id = v_player.id;

        END IF;

      ELSE
        RAISE EXCEPTION
          'Unsupported membership duration type';
      END IF;

    -- SUBSCRIPTION

    ELSIF v_payment.offer_type_snapshot = 'subscription' THEN

      IF v_payment.offer_id IS NULL
        OR v_payment.duration_type_snapshot NOT IN (
          'days',
          'months'
        )
        OR v_payment.duration_value_snapshot IS NULL
        OR v_payment.duration_value_snapshot <= 0
      THEN
        RAISE EXCEPTION
          'Invalid subscription duration snapshot';
      END IF;

      -- Find the latest unexpired period for THIS offer only.

      SELECT sp.expires_at
      INTO v_latest_subscription_expiry
      FROM public.server_subscription_periods sp
      WHERE sp.server_id = v_payment.server_id
        AND sp.player_id = v_payment.player_id
        AND sp.offer_id = v_payment.offer_id
        AND sp.expires_at > CURRENT_DATE
      ORDER BY sp.expires_at DESC, sp.created_at DESC
      LIMIT 1;

      -- Extend this offer independently.

      IF v_latest_subscription_expiry IS NOT NULL THEN
        v_subscription_start :=
          v_latest_subscription_expiry;
      ELSE
        v_subscription_start :=
          CURRENT_DATE;
      END IF;

      -- Calculate exclusive expiration date.

      IF v_payment.duration_type_snapshot = 'days' THEN

        v_subscription_expiry :=
          v_subscription_start
          + v_payment.duration_value_snapshot;

      ELSE

        v_subscription_expiry :=
          (
            v_subscription_start
            + make_interval(
                months =>
                  v_payment.duration_value_snapshot
              )
          )::date;

      END IF;

      INSERT INTO public.server_subscription_periods (
        server_id,
        player_id,
        offer_id,
        payment_id,
        starts_at,
        expires_at
      )
      VALUES (
        v_payment.server_id,
        v_payment.player_id,
        v_payment.offer_id,
        v_payment.id,
        v_subscription_start,
        v_subscription_expiry
      );

      -- Subscription does not change membership or game access.

      v_new_paid_through := v_player.paid_through;

    -- PERK / PRODUCT

    ELSIF v_payment.offer_type_snapshot IN (
      'perk',
      'product'
    ) THEN

      IF v_payment.duration_type_snapshot IS NOT NULL
        OR v_payment.duration_value_snapshot IS NOT NULL
      THEN
        RAISE EXCEPTION
          'Perk and product offers cannot have membership duration';
      END IF;

      INSERT INTO public.server_purchases (
        server_id,
        player_id,
        payment_id,
        fulfillment_status
      )
      VALUES (
        v_payment.server_id,
        v_payment.player_id,
        v_payment.id,
        'pending'
      );

      v_new_paid_through := v_player.paid_through;

    ELSE

      RAISE EXCEPTION 'Unsupported offer type';

    END IF;

  END IF;

  -- 9. APPROVE PAYMENT

  UPDATE public.server_payments
  SET
    status = 'approved',
    reviewed_by = v_user_id,
    reviewed_at = now()
  WHERE id = v_payment.id;

  -- 10. RETURN MEMBERSHIP DATE

  RETURN v_new_paid_through;
END;
$function$;
