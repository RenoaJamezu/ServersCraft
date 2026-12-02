
-- Allow staff to access expense entries according to server permissions.
-- Owners retain full access through has_server_permission().

DROP POLICY IF EXISTS server_expense_entries_select_owner
ON public.server_expense_entries;

DROP POLICY IF EXISTS server_expense_entries_insert_owner
ON public.server_expense_entries;

DROP POLICY IF EXISTS server_expense_entries_update_owner
ON public.server_expense_entries;

DROP POLICY IF EXISTS server_expense_entries_delete_owner
ON public.server_expense_entries;

CREATE POLICY server_expense_entries_select_permission
ON public.server_expense_entries
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'expenses.view')
);

CREATE POLICY server_expense_entries_insert_permission
ON public.server_expense_entries
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_server_permission(server_id, 'expenses.manage')
  AND created_by = (SELECT auth.uid())
);

CREATE POLICY server_expense_entries_update_permission
ON public.server_expense_entries
FOR UPDATE
TO authenticated
USING (
  public.has_server_permission(server_id, 'expenses.manage')
)
WITH CHECK (
  public.has_server_permission(server_id, 'expenses.manage')
);

CREATE POLICY server_expense_entries_delete_permission
ON public.server_expense_entries
FOR DELETE
TO authenticated
USING (
  public.has_server_permission(server_id, 'expenses.manage')
);
