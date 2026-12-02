
-- Allow staff to view and manage manual income
-- according to their server-specific permissions.

DROP POLICY IF EXISTS server_income_entries_select_owner
ON public.server_income_entries;

DROP POLICY IF EXISTS server_income_entries_insert_owner
ON public.server_income_entries;

DROP POLICY IF EXISTS server_income_entries_update_owner
ON public.server_income_entries;

DROP POLICY IF EXISTS server_income_entries_delete_owner
ON public.server_income_entries;


CREATE POLICY server_income_entries_select_permission
ON public.server_income_entries
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'income.view')
);


CREATE POLICY server_income_entries_insert_permission
ON public.server_income_entries
FOR INSERT
TO authenticated
WITH CHECK (
  public.has_server_permission(server_id, 'income.manage')
  AND created_by = (SELECT auth.uid())
);


CREATE POLICY server_income_entries_update_permission
ON public.server_income_entries
FOR UPDATE
TO authenticated
USING (
  public.has_server_permission(server_id, 'income.manage')
)
WITH CHECK (
  public.has_server_permission(server_id, 'income.manage')
);


CREATE POLICY server_income_entries_delete_permission
ON public.server_income_entries
FOR DELETE
TO authenticated
USING (
  public.has_server_permission(server_id, 'income.manage')
);
