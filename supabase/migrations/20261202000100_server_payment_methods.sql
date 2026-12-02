
-- =========================================================
-- Server payment methods
-- =========================================================

CREATE TABLE public.server_payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  server_id uuid NOT NULL
    REFERENCES public.servers(id)
    ON DELETE CASCADE,

  name text NOT NULL,
  account_name text,
  account_number text,
  payment_link text,
  instructions text,

  is_enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT server_payment_methods_name_length
    CHECK (char_length(trim(name)) BETWEEN 1 AND 50),

  CONSTRAINT server_payment_methods_account_name_length
    CHECK (
      account_name IS NULL
      OR char_length(account_name) <= 120
    ),

  CONSTRAINT server_payment_methods_account_number_length
    CHECK (
      account_number IS NULL
      OR char_length(account_number) <= 255
    ),

  CONSTRAINT server_payment_methods_payment_link_length
    CHECK (
      payment_link IS NULL
      OR char_length(payment_link) <= 2048
    ),

  CONSTRAINT server_payment_methods_instructions_length
    CHECK (
      instructions IS NULL
      OR char_length(instructions) <= 1000
    ),

  CONSTRAINT server_payment_methods_has_payment_details
    CHECK (
      NULLIF(trim(account_number), '') IS NOT NULL
      OR NULLIF(trim(payment_link), '') IS NOT NULL
    )
);

-- Prevent duplicate method names within the same server.
CREATE UNIQUE INDEX server_payment_methods_server_name_uidx
  ON public.server_payment_methods (server_id, lower(name));

-- Efficiently load enabled methods in display order.
CREATE INDEX server_payment_methods_enabled_idx
  ON public.server_payment_methods (server_id, sort_order, created_at)
  WHERE is_enabled = true;

-- =========================================================
-- Updated timestamp
-- =========================================================

CREATE OR REPLACE FUNCTION public.touch_server_payment_method_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER server_payment_methods_updated_at
  BEFORE UPDATE ON public.server_payment_methods
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_server_payment_method_updated_at();

-- =========================================================
-- Row Level Security
-- =========================================================

ALTER TABLE public.server_payment_methods ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.server_payment_methods
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.server_payment_methods
  TO authenticated;

-- Owners can view all their payment methods.
-- Active server members can only view enabled methods.
CREATE POLICY server_payment_methods_select
  ON public.server_payment_methods
  FOR SELECT
  TO authenticated
  USING (
    public.is_server_owner(server_id)
    OR (
      is_enabled = true
      AND public.has_active_server_membership(server_id)
    )
  );

-- Only the server owner can add methods.
CREATE POLICY server_payment_methods_insert
  ON public.server_payment_methods
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_server_owner(server_id)
  );

-- Only the server owner can edit methods.
CREATE POLICY server_payment_methods_update
  ON public.server_payment_methods
  FOR UPDATE
  TO authenticated
  USING (
    public.is_server_owner(server_id)
  )
  WITH CHECK (
    public.is_server_owner(server_id)
  );

-- Only the server owner can delete methods.
CREATE POLICY server_payment_methods_delete
  ON public.server_payment_methods
  FOR DELETE
  TO authenticated
  USING (
    public.is_server_owner(server_id)
  );
