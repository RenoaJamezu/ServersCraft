
CREATE OR REPLACE FUNCTION public.submit_server_payment(
  p_player_id uuid,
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
DECLARE
  v_user_id uuid := auth.uid();
  v_player public.players%ROWTYPE;
  v_fee numeric(12,2);
  v_months integer;
  v_payment_id uuid;
  v_payment_method_name text;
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

  -- Validate that the selected method belongs to this server
  -- and is currently enabled.
  -- Lock the row to prevent concurrent disabling or deletion.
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

  -- The receipt must be stored under this player's own folder.
  IF (storage.foldername(p_receipt_path))[1]
       IS DISTINCT FROM v_player.server_id::text
    OR (storage.foldername(p_receipt_path))[2]
       IS DISTINCT FROM v_player.id::text
    OR array_length(storage.foldername(p_receipt_path), 1) <> 2
  THEN
    RAISE EXCEPTION 'Invalid receipt storage path';
  END IF;

  -- Confirm that the uploaded file actually exists.
  IF NOT EXISTS (
    SELECT 1
    FROM storage.objects o
    WHERE o.bucket_id = 'payment-receipts'
      AND o.name = p_receipt_path
  ) THEN
    RAISE EXCEPTION 'Uploaded payment receipt was not found';
  END IF;

  -- Prevent reusing a receipt already attached to another payment.
  IF EXISTS (
    SELECT 1
    FROM public.server_payments sp
    WHERE sp.receipt_path = p_receipt_path
  ) THEN
    RAISE EXCEPTION 'This receipt has already been submitted';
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
    payment_reference,
    receipt_path,
    description
  )
  VALUES (
    v_player.server_id,
    v_player.id,
    p_amount,
    v_fee,
    v_months,
    v_payment_method_name,
    NULL,
    p_receipt_path,
    NULLIF(btrim(p_description), '')
  )
  RETURNING id INTO v_payment_id;

  UPDATE public.players
  SET payment_status =
    CASE
      WHEN paid_through > CURRENT_DATE THEN 'paid'
      ELSE 'pending'
    END
  WHERE id = v_player.id;

  RETURN v_payment_id;
END;
$function$;
