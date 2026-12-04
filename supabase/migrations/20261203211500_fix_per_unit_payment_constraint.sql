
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
