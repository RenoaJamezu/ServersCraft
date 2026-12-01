
CREATE TABLE public.server_expense_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  server_id uuid NOT NULL
    REFERENCES public.servers(id)
    ON DELETE RESTRICT,

  amount numeric(12, 2) NOT NULL
    CHECK (amount > 0),

  date_incurred date NOT NULL,

  description text NOT NULL
    CHECK (
      char_length(btrim(description)) BETWEEN 1 AND 200
    ),

  notes text
    CHECK (
      notes IS NULL OR char_length(notes) <= 2000
    ),

  created_by uuid NOT NULL DEFAULT auth.uid()
    REFERENCES public.profiles(id)
    ON DELETE RESTRICT,

  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX server_expense_entries_server_date_idx
ON public.server_expense_entries (
  server_id,
  date_incurred DESC,
  created_at DESC
);

CREATE OR REPLACE FUNCTION public.set_server_expense_entry_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER set_server_expense_entry_updated_at
BEFORE UPDATE ON public.server_expense_entries
FOR EACH ROW
EXECUTE FUNCTION public.set_server_expense_entry_updated_at();

ALTER TABLE public.server_expense_entries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.server_expense_entries
FROM PUBLIC, anon, authenticated;

CREATE POLICY server_expense_entries_select_owner
ON public.server_expense_entries
FOR SELECT
TO authenticated
USING (public.is_server_owner(server_id));

CREATE POLICY server_expense_entries_insert_owner
ON public.server_expense_entries
FOR INSERT
TO authenticated
WITH CHECK (
  public.is_server_owner(server_id)
  AND created_by = (SELECT auth.uid())
);

CREATE POLICY server_expense_entries_update_owner
ON public.server_expense_entries
FOR UPDATE
TO authenticated
USING (public.is_server_owner(server_id))
WITH CHECK (public.is_server_owner(server_id));

CREATE POLICY server_expense_entries_delete_owner
ON public.server_expense_entries
FOR DELETE
TO authenticated
USING (public.is_server_owner(server_id));

GRANT SELECT, DELETE
ON public.server_expense_entries
TO authenticated;

GRANT INSERT (
  server_id,
  amount,
  date_incurred,
  description,
  notes
)
ON public.server_expense_entries
TO authenticated;

GRANT UPDATE (
  amount,
  date_incurred,
  description,
  notes
)
ON public.server_expense_entries
TO authenticated;

REVOKE ALL ON FUNCTION public.set_server_expense_entry_updated_at()
FROM PUBLIC, anon, authenticated;
