import { Pencil, Receipt, Trash2 } from "lucide-react";

import {
  formatExpenseCurrency,
  formatExpenseDate,
  type ExpenseRecord,
} from "../utils/expenseHelpers";

type ExpenseTableProps = {
  expenses: ExpenseRecord[];
  currencyCode: string;
  timezone: string;
  canManageExpenses?: boolean;
  onEdit: (expenseId: string) => void;
  onDelete: (expenseId: string) => void;
  saving: boolean;
};

export default function ExpenseTable({
  expenses,
  currencyCode,
  timezone,
  canManageExpenses = false,
  onEdit,
  onDelete,
  saving,
}: ExpenseTableProps) {
  if (expenses.length === 0) {
    return (
      <section
        aria-label="Expense results"
        className="rounded-xl border border-zinc-800 bg-zinc-900/30 px-5 py-14 text-center"
      >
        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/50 text-zinc-500"
        >
          <Receipt size={21} />
        </div>

        <h3 className="mt-4 text-sm font-semibold text-zinc-100">
          No expenses found
        </h3>

        <p className="mt-1 text-sm leading-6 text-zinc-500">
          {canManageExpenses
            ? "Add an expense or adjust your search."
            : "Expenses matching your search will appear here."}
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Expense results"
      className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <caption className="sr-only">Server expense history</caption>

          <thead className="border-b border-zinc-800 bg-zinc-900/70">
            <tr>
              <th
                scope="col"
                className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Description
              </th>
              <th
                scope="col"
                className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Date
              </th>
              <th
                scope="col"
                className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Notes
              </th>
              <th
                scope="col"
                className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Amount
              </th>
              <th
                scope="col"
                className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                {canManageExpenses ? "Actions" : ""}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70">
            {expenses.map((expense) => (
              <tr
                key={expense.id}
                className="transition-colors hover:bg-zinc-800/20"
              >
                <td className="px-5 py-4">
                  <p className="font-medium text-zinc-200">
                    {expense.description}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-sm text-zinc-400">
                  {formatExpenseDate(expense.date_incurred, timezone)}
                </td>

                <td className="max-w-xs px-5 py-4">
                  <p
                    className="truncate text-sm text-zinc-500"
                    title={expense.notes || ""}
                  >
                    {expense.notes || "—"}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums text-red-400">
                  {formatExpenseCurrency(expense.amount, currencyCode)}
                </td>

                <td className="px-5 py-4">
                  {canManageExpenses && (
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(expense.id)}
                        disabled={saving}
                        aria-label={`Edit ${expense.description}`}
                        title="Edit expense"
                        className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Pencil size={16} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDelete(expense.id)}
                        disabled={saving}
                        aria-label={`Delete ${expense.description}`}
                        title="Delete expense"
                        className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
