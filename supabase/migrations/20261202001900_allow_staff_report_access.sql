
-- Allow staff with reports.view to read all financial
-- records required by the Reports page.
--
-- Existing write permissions and other SELECT policies remain unchanged.

CREATE POLICY server_payments_select_reports
ON public.server_payments
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'reports.view')
);

CREATE POLICY server_income_entries_select_reports
ON public.server_income_entries
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'reports.view')
);

CREATE POLICY server_expense_entries_select_reports
ON public.server_expense_entries
FOR SELECT
TO authenticated
USING (
  public.has_server_permission(server_id, 'reports.view')
);
