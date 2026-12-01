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
  onEdit: (expenseId: string) => void;
  onDelete: (expenseId: string) => void;
  saving: boolean;
};

export default function ExpenseTable({
  expenses,
  currencyCode,
  timezone,
  onEdit,
  onDelete,
  saving,
}: ExpenseTableProps) {
  if (expenses.length === 0) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 px-5 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-zinc-800 text-zinc-500">
          <Receipt size={21} />
        </div>

        <h3 className="mt-4 text-sm font-semibold text-white">
          No expenses found
        </h3>

        <p className="mt-1 text-sm text-zinc-500">
          Add an expense or adjust your search.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900/70 text-xs uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-5 py-4 font-semibold">Description</th>
              <th className="px-5 py-4 font-semibold">Date</th>
              <th className="px-5 py-4 font-semibold">Notes</th>
              <th className="px-5 py-4 text-right font-semibold">Amount</th>
              <th className="px-5 py-4 text-right font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70">
            {expenses.map((expense) => (
              <tr key={expense.id} className="transition hover:bg-zinc-900/60">
                <td className="px-5 py-4">
                  <p className="font-medium text-zinc-200">
                    {expense.description}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-zinc-400">
                  {formatExpenseDate(expense.date_incurred, timezone)}
                </td>

                <td className="max-w-xs px-5 py-4">
                  <p
                    className="truncate text-zinc-500"
                    title={expense.notes || ""}
                  >
                    {expense.notes || "—"}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-right font-semibold text-red-400">
                  {formatExpenseCurrency(expense.amount, currencyCode)}
                </td>

                <td className="px-5 py-4">
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(expense.id)}
                      disabled={saving}
                      aria-label={`Edit ${expense.description}`}
                      title="Edit expense"
                      className="rounded-lg border border-zinc-700 p-2 text-zinc-400 transition hover:border-emerald-400/30 hover:bg-emerald-400/10 hover:text-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDelete(expense.id)}
                      disabled={saving}
                      aria-label={`Delete ${expense.description}`}
                      title="Delete expense"
                      className="rounded-lg border border-zinc-700 p-2 text-zinc-400 transition hover:border-red-400/30 hover:bg-red-400/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
