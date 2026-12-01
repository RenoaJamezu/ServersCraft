
-- Manual income records for individual servers.
-- These records are separate from player membership payments.

CREATE TABLE public.server_income_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  server_id uuid NOT NULL
    REFERENCES public.servers(id) ON DELETE RESTRICT,

  amount numeric(12, 2) NOT NULL
    CHECK (amount > 0),

  date_received date NOT NULL,

  description text NOT NULL
    CHECK (char_length(btrim(description)) BETWEEN 1 AND 200),

  notes text
    CHECK (notes IS NULL OR char_length(notes) <= 2000),

  created_by uuid NOT NULL DEFAULT auth.uid()
    REFERENCES public.profiles(id) ON DELETE RESTRICT,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX server_income_entries_server_date_idx
  ON public.server_income_entries (
    server_id,
    date_received DESC,
    created_at DESC
  );

-- Keep updated_at current when an owner edits an entry.
CREATE OR REPLACE FUNCTION public.set_server_income_entry_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER server_income_entries_updated_at
BEFORE UPDATE ON public.server_income_entries
FOR EACH ROW
EXECUTE FUNCTION public.set_server_income_entry_updated_at();

-- Enable row-level security.
ALTER TABLE public.server_income_entries ENABLE ROW LEVEL SECURITY;

-- Remove default access.
REVOKE ALL ON public.server_income_entries
  FROM PUBLIC, anon, authenticated;

-- Owners can read their server's manual income.
CREATE POLICY server_income_entries_select_owner
ON public.server_income_entries
FOR SELECT
TO authenticated
USING (
  public.is_server_owner(server_id)
);

-- Owners can add manual income to their server.
CREATE POLICY server_income_entries_insert_owner
ON public.server_income_entries
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_server_owner(server_id)
  AND created_by = (SELECT auth.uid())
);

-- Owners can edit their server's manual income.
CREATE POLICY server_income_entries_update_owner
ON public.server_income_entries
FOR UPDATE
TO authenticated
USING (
  public.is_server_owner(server_id)
)
WITH CHECK (
  public.is_server_owner(server_id)
);

-- Owners can delete their server's manual income.
CREATE POLICY server_income_entries_delete_owner
ON public.server_income_entries
FOR DELETE
TO authenticated
USING (
  public.is_server_owner(server_id)
);

-- Grant only the operations and columns the frontend needs.
GRANT SELECT, DELETE
ON public.server_income_entries
TO authenticated;

GRANT INSERT (
  server_id,
  amount,
  date_received,
  description,
  notes
)
ON public.server_income_entries
TO authenticated;

GRANT UPDATE (
  amount,
  date_received,
  description,
  notes
)
ON public.server_income_entries
TO authenticated;

-- Prevent authenticated users from directly invoking the trigger function.
REVOKE ALL ON FUNCTION public.set_server_income_entry_updated_at()
  FROM PUBLIC, anon, authenticated;
