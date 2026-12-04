
BEGIN;

-- Add pricing configuration to offers.
ALTER TABLE public.server_offers
  ADD COLUMN pricing_model text NOT NULL DEFAULT 'fixed',
  ADD COLUMN pricing_input_type text NOT NULL DEFAULT 'none',
  ADD COLUMN unit_label text;

ALTER TABLE public.server_offers
  ADD CONSTRAINT server_offers_pricing_check
  CHECK (
    (
      pricing_model = 'fixed'
      AND pricing_input_type = 'none'
      AND unit_label IS NULL
    )
    OR
    (
      pricing_model = 'per_unit'
      AND offer_type IN ('perk', 'product')
      AND pricing_input_type IN ('text', 'quantity')
      AND unit_label IS NOT NULL
      AND unit_label = btrim(unit_label)
      AND char_length(unit_label) BETWEEN 1 AND 30
    )
  );

-- Add immutable pricing snapshots to payments.
ALTER TABLE public.server_payments
  ADD COLUMN pricing_model_snapshot text NOT NULL DEFAULT 'fixed',
  ADD COLUMN pricing_input_type_snapshot text NOT NULL DEFAULT 'none',
  ADD COLUMN unit_price_snapshot numeric,
  ADD COLUMN quantity_snapshot integer,
  ADD COLUMN unit_label_snapshot text,
  ADD COLUMN buyer_input_snapshot text,
  ADD COLUMN total_price_snapshot numeric;

-- Preserve the original pricing information for existing offer payments.
UPDATE public.server_payments
SET
  pricing_model_snapshot = 'fixed',
  pricing_input_type_snapshot = 'none',
  unit_price_snapshot = offer_price_snapshot,
  quantity_snapshot = 1,
  unit_label_snapshot = NULL,
  buyer_input_snapshot = NULL,
  total_price_snapshot = amount
WHERE offer_id IS NOT NULL;

-- Replace the old constraint that required amount to equal offer_price_snapshot.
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
      AND offer_type_snapshot IN (
        'membership',
        'perk',
        'product',
        'subscription'
      )
      AND offer_price_snapshot IS NOT NULL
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
          AND unit_price_snapshot = offer_price_snapshot
          AND quantity_snapshot BETWEEN 1 AND 10000
          AND unit_label_snapshot IS NOT NULL
          AND unit_label_snapshot = btrim(unit_label_snapshot)
          AND char_length(unit_label_snapshot) BETWEEN 1 AND 30
          AND total_price_snapshot = amount
          AND total_price_snapshot =
            unit_price_snapshot * quantity_snapshot
          AND (
            (
              pricing_input_type_snapshot = 'text'
              AND buyer_input_snapshot IS NOT NULL
              AND buyer_input_snapshot = btrim(buyer_input_snapshot)
              AND char_length(buyer_input_snapshot) BETWEEN 1 AND 2000
              AND char_length(
                regexp_replace(
                  buyer_input_snapshot,
                  '[[:space:]]',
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
            (
              duration_type_snapshot = 'days'
              AND duration_value_snapshot BETWEEN 1 AND 36500
            )
            OR
            (
              duration_type_snapshot = 'months'
              AND duration_value_snapshot BETWEEN 1 AND 1200
            )
            OR
            (
              duration_type_snapshot = 'lifetime'
              AND duration_value_snapshot IS NULL
            )
          )
        )
        OR
        (
          offer_type_snapshot = 'subscription'
          AND duration_type_snapshot IN ('days', 'months')
          AND (
            (
              duration_type_snapshot = 'days'
              AND duration_value_snapshot BETWEEN 1 AND 36500
            )
            OR
            (
              duration_type_snapshot = 'months'
              AND duration_value_snapshot BETWEEN 1 AND 1200
            )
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

COMMIT;
