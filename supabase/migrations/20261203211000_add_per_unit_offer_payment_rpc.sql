
BEGIN;

-- Keep offer_price_snapshot as the final amount charged.
-- Store the unit price separately.
ALTER TABLE public.server_payments
  DROP CONSTRAINT server_payments_purchase_format_check;

ALTER TABLE public.server_payments
  ADD CONSTRAINT server_payments_purchase_format_check
  CHECK (
    (
      offer_id IS NULL
      AND monthly_fee_snapshot IS NOT NULL
      AND monthly_fee_snapshot > 0
      AND months_purchased BETWEEN 1 AND 120
      AND offer_name_snapshot IS NULL
      AND offer_type_snapshot IS NULL
      AND offer_price_snapshot IS NULL
      AND offer_description_snapshot IS NULL
      AND duration_type_snapshot IS NULL
      AND duration_value_snapshot IS NULL
    )
    OR
    (
      offer_id IS NOT NULL
      AND monthly_fee_snapshot IS NULL
      AND months_purchased IS NULL
      AND offer_name_snapshot IS NOT NULL
      AND char_length(btrim(offer_name_snapshot)) BETWEEN 2 AND 80
      AND offer_type_snapshot IN ('membership', 'perk', 'product', 'subscription')
      AND offer_price_snapshot > 0
      AND (
        (
          pricing_model_snapshot = 'fixed'
          AND pricing_input_type_snapshot = 'none'
          AND unit_price_snapshot = offer_price_snapshot
          AND quantity_snapshot = 1
          AND unit_label_snapshot IS NULL
          AND buyer_input_snapshot IS NULL
          AND total_price_snapshot = amount
          AND amount = offer_price_snapshot
        )
        OR
        (
          pricing_model_snapshot = 'per_unit'
          AND offer_type_snapshot IN ('perk', 'product')
          AND pricing_input_type_snapshot IN ('text', 'quantity')
          AND unit_price_snapshot > 0
          AND quantity_snapshot BETWEEN 1 AND 10000
          AND unit_label_snapshot IS NOT NULL
          AND unit_label_snapshot = btrim(unit_label_snapshot)
          AND char_length(unit_label_snapshot) BETWEEN 1 AND 30
          AND total_price_snapshot = amount
          AND offer_price_snapshot = total_price_snapshot
          AND total_price_snapshot = unit_price_snapshot * quantity_snapshot
          AND (
            (
              pricing_input_type_snapshot = 'text'
              AND buyer_input_snapshot IS NOT NULL
              AND buyer_input_snapshot = btrim(buyer_input_snapshot)
              AND char_length(buyer_input_snapshot) BETWEEN 1 AND 2000
              AND char_length(
                regexp_replace(
                  buyer_input_snapshot,
                  '[^[:alpha:]]',
                  '',
                  'g'
                )
              ) = quantity_snapshot
            )
            OR
            (
              pricing_input_type_snapshot = 'quantity'
              AND buyer_input_snapshot IS NULL
            )
          )
        )
      )
      AND (
        (
          offer_type_snapshot = 'membership'
          AND duration_type_snapshot IS NOT NULL
          AND (
            (duration_type_snapshot = 'days' AND duration_value_snapshot BETWEEN 1 AND 36500)
            OR (duration_type_snapshot = 'months' AND duration_value_snapshot BETWEEN 1 AND 1200)
            OR (duration_type_snapshot = 'lifetime' AND duration_value_snapshot IS NULL)
          )
        )
        OR
        (
          offer_type_snapshot = 'subscription'
          AND duration_type_snapshot IN ('days', 'months')
          AND (
            (duration_type_snapshot = 'days' AND duration_value_snapshot BETWEEN 1 AND 36500)
            OR (duration_type_snapshot = 'months' AND duration_value_snapshot BETWEEN 1 AND 1200)
          )
        )
        OR
        (
          offer_type_snapshot IN ('perk', 'product')
          AND duration_type_snapshot IS NULL
          AND duration_value_snapshot IS NULL
        )
      )
    )
  );

-- New server-authoritative payment submission function.
CREATE OR REPLACE FUNCTION public.submit_server_offer_payment_v2(
  p_player_id uuid,
  p_offer_id uuid,
  p_payment_method text,
  p_receipt_path text,
  p_description text,
  p_quantity integer,
  p_buyer_input text,
  p_expected_amount numeric
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_player public.players%ROWTYPE;
  v_offer public.server_offers%ROWTYPE;
  v_payment_id uuid;
  v_payment_method_name text;
  v_quantity integer;
  v_total numeric;
  v_buyer_input text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_payment_method IS NULL
    OR p_payment_method <> btrim(p_payment_method)
    OR char_length(p_payment_method) NOT BETWEEN 1 AND 50
  THEN
    RAISE EXCEPTION 'Invalid payment method';
  END IF;

  IF p_receipt_path IS NULL
    OR p_receipt_path <> btrim(p_receipt_path)
    OR char_length(p_receipt_path) > 500
  THEN
    RAISE EXCEPTION 'A valid payment receipt is required';
  END IF;

  IF p_description IS NOT NULL
    AND char_length(p_description) > 1000
  THEN
    RAISE EXCEPTION 'Description must not exceed 1000 characters';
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

  SELECT *
  INTO v_offer
  FROM public.server_offers
  WHERE id = p_offer_id
    AND server_id = v_player.server_id
    AND is_active = true
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This offer is unavailable. Please select an active offer.';
  END IF;

  -- Calculate the total on the server.
  IF v_offer.pricing_model = 'fixed' THEN
    IF v_offer.pricing_input_type <> 'none'
      OR v_offer.unit_label IS NOT NULL
      OR p_quantity IS NOT NULL
      OR p_buyer_input IS NOT NULL
    THEN
      RAISE EXCEPTION 'Invalid fixed-price offer input';
    END IF;

    v_quantity := 1;
    v_buyer_input := NULL;
    v_total := v_offer.price;

  ELSIF v_offer.pricing_model = 'per_unit' THEN
    IF v_offer.offer_type NOT IN ('perk', 'product') THEN
      RAISE EXCEPTION 'Per-unit pricing is not supported for this offer type';
    END IF;

    IF v_offer.pricing_input_type = 'text' THEN
      IF p_quantity IS NOT NULL
        OR p_buyer_input IS NULL
        OR p_buyer_input <> btrim(p_buyer_input)
        OR char_length(p_buyer_input) NOT BETWEEN 1 AND 2000
      THEN
        RAISE EXCEPTION 'Invalid text input for this offer';
      END IF;

      v_buyer_input := p_buyer_input;

      -- Bill alphabetic letters only. Spaces, digits and punctuation are free.
      v_quantity := char_length(
        regexp_replace(v_buyer_input, '[^[:alpha:]]', '', 'g')
      );

    ELSIF v_offer.pricing_input_type = 'quantity' THEN
      IF p_quantity IS NULL
        OR p_quantity NOT BETWEEN 1 AND 10000
        OR p_buyer_input IS NOT NULL
      THEN
        RAISE EXCEPTION 'Enter a valid quantity between 1 and 10000';
      END IF;

      v_quantity := p_quantity;
      v_buyer_input := NULL;

    ELSE
      RAISE EXCEPTION 'Invalid pricing input configuration';
    END IF;

    IF v_quantity IS NULL OR v_quantity NOT BETWEEN 1 AND 10000 THEN
      RAISE EXCEPTION 'The entered text must contain between 1 and 10000 letters';
    END IF;

    v_total := v_offer.price * v_quantity;

  ELSE
    RAISE EXCEPTION 'Unsupported offer pricing model';
  END IF;

  IF v_total IS NULL OR v_total <= 0 THEN
    RAISE EXCEPTION 'Invalid calculated payment amount';
  END IF;

  -- Compatibility check for callers using the old fixed-price interface.
  IF p_expected_amount IS NOT NULL
    AND p_expected_amount <> v_total
  THEN
    RAISE EXCEPTION 'Payment amount does not match the calculated offer price';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.servers s
    WHERE s.id = v_player.server_id
      AND s.status = 'active'
      AND s.payment_enabled = true
  ) THEN
    RAISE EXCEPTION 'Payments are unavailable for this server';
  END IF;

  SELECT m.name
  INTO v_payment_method_name
  FROM public.server_payment_methods m
  WHERE m.server_id = v_player.server_id
    AND lower(m.name) = lower(btrim(p_payment_method))
    AND m.is_enabled = true
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'This payment method is unavailable. Please select an enabled payment method.';
  END IF;

  IF (storage.foldername(p_receipt_path))[1]
      IS DISTINCT FROM v_player.server_id::text
    OR (storage.foldername(p_receipt_path))[2]
      IS DISTINCT FROM v_player.id::text
    OR array_length(storage.foldername(p_receipt_path), 1) <> 2
  THEN
    RAISE EXCEPTION 'Invalid receipt storage path';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM storage.objects o
    WHERE o.bucket_id = 'payment-receipts'
      AND o.name = p_receipt_path
  ) THEN
    RAISE EXCEPTION 'Uploaded payment receipt was not found';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.server_payments sp
    WHERE sp.receipt_path = p_receipt_path
  ) THEN
    RAISE EXCEPTION 'This receipt has already been submitted';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.server_payments sp
    WHERE sp.player_id = v_player.id
      AND sp.status = 'pending'
  ) THEN
    RAISE EXCEPTION 'You already have a pending payment. Wait for it to be reviewed before submitting another.';
  END IF;

  INSERT INTO public.server_payments (
    server_id,
    player_id,
    amount,
    monthly_fee_snapshot,
    months_purchased,
    payment_method,
    payment_reference,
    receipt_path,
    description,
    offer_id,
    offer_name_snapshot,
    offer_type_snapshot,
    offer_price_snapshot,
    offer_description_snapshot,
    duration_type_snapshot,
    duration_value_snapshot,
    pricing_model_snapshot,
    pricing_input_type_snapshot,
    unit_price_snapshot,
    quantity_snapshot,
    unit_label_snapshot,
    buyer_input_snapshot,
    total_price_snapshot
  )
  VALUES (
    v_player.server_id,
    v_player.id,
    v_total,
    NULL,
    NULL,
    v_payment_method_name,
    NULL,
    p_receipt_path,
    NULLIF(btrim(p_description), ''),
    v_offer.id,
    v_offer.name,
    v_offer.offer_type,
    v_total,
    v_offer.description,
    v_offer.duration_type,
    v_offer.duration_value,
    v_offer.pricing_model,
    v_offer.pricing_input_type,
    v_offer.price,
    v_quantity,
    v_offer.unit_label,
    v_buyer_input,
    v_total
  )
  RETURNING id INTO v_payment_id;

  IF v_offer.offer_type = 'membership' THEN
    UPDATE public.players
    SET payment_status =
      CASE
        WHEN membership_is_lifetime = true THEN 'paid'
        WHEN paid_through > CURRENT_DATE THEN 'paid'
        ELSE 'pending'
      END
    WHERE id = v_player.id;
  END IF;

  RETURN v_payment_id;
END;
$function$;

-- Keep the existing six-argument RPC compatible with fixed-price offers.
CREATE OR REPLACE FUNCTION public.submit_server_offer_payment(
  p_player_id uuid,
  p_offer_id uuid,
  p_amount numeric,
  p_payment_method text,
  p_receipt_path text,
  p_description text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero';
  END IF;

  RETURN public.submit_server_offer_payment_v2(
    p_player_id,
    p_offer_id,
    p_payment_method,
    p_receipt_path,
    p_description,
    NULL,
    NULL,
    p_amount
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.submit_server_offer_payment_v2(
  uuid, uuid, text, text, text, integer, text, numeric
) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.submit_server_offer_payment_v2(
  uuid, uuid, text, text, text, integer, text, numeric
) TO authenticated;

GRANT EXECUTE ON FUNCTION public.submit_server_offer_payment(
  uuid, uuid, numeric, text, text, text
) TO authenticated;

COMMIT;
