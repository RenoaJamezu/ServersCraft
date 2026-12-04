import { ArrowDownLeft, Pencil, Trash2, Wallet } from "lucide-react";

import {
  formatCurrency,
  formatTransactionDate,
  getPaymentStatusClasses,
  type PaymentStatus,
  type TransactionRecord,
} from "../utils/transactionHelpers";

type TransactionTableProps = {
  transactions: TransactionRecord[];
  currencyCode?: string;
  timezone?: string;
  canManageIncome?: boolean;
  onEditManualIncome: (id: string) => void;
  onDeleteManualIncome: (id: string) => void;
};

function StatusBadge({ status }: { status: PaymentStatus | "recorded" }) {
  const classes =
    status === "recorded"
      ? "border-blue-500/20 bg-blue-500/10 text-blue-400"
      : getPaymentStatusClasses(status);

  const label = status === "recorded" ? "Recorded" : status;

  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${classes}`}
    >
      {label}
    </span>
  );
}

export default function TransactionTable({
  transactions,
  currencyCode = "PHP",
  timezone = "Asia/Manila",
  canManageIncome = false,
  onEditManualIncome,
  onDeleteManualIncome,
}: TransactionTableProps) {
  if (transactions.length === 0) {
    return (
      <section
        aria-label="Transaction results"
        className="rounded-xl border border-zinc-800 bg-zinc-900/30 px-5 py-14 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/50 text-zinc-500">
          <Wallet size={21} aria-hidden="true" />
        </div>

        <h3 className="mt-4 text-sm font-semibold text-zinc-100">
          No transactions found
        </h3>

        <p className="mt-1 text-sm leading-6 text-zinc-500">
          Transactions matching your filters will appear here.
        </p>
      </section>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] text-left">
          <caption className="sr-only">Transaction history</caption>

          <thead className="border-b border-zinc-800 bg-zinc-900/70">
            <tr>
              <th
                scope="col"
                className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Transaction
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
                Type
              </th>
              <th
                scope="col"
                className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-zinc-500"
              >
                Status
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
                {canManageIncome ? "Actions" : ""}
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70">
            {transactions.map((transaction) => {
              const isManualIncome = transaction.type === "manual_income";

              return (
                <tr
                  key={`${transaction.type}-${transaction.id}`}
                  className="transition-colors hover:bg-zinc-800/20"
                >
                  <td className="max-w-xs px-5 py-4">
                    <p className="truncate text-sm font-medium text-zinc-200">
                      {transaction.description}
                    </p>

                    {transaction.player_username && (
                      <p className="mt-1 text-xs text-zinc-500">
                        {transaction.player_username}
                        {transaction.months_purchased
                          ? ` · ${transaction.months_purchased} month${transaction.months_purchased === 1 ? "" : "s"}`
                          : ""}
                      </p>
                    )}

                    {transaction.notes && (
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {transaction.notes}
                      </p>
                    )}
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-sm text-zinc-400">
                    {formatTransactionDate(transaction.date, timezone)}
                  </td>

                  <td className="px-5 py-4">
                    <span className="inline-flex items-center gap-2 text-sm text-zinc-300">
                      {isManualIncome ? (
                        <ArrowDownLeft
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-blue-400"
                        />
                      ) : (
                        <Wallet
                          size={15}
                          aria-hidden="true"
                          className="shrink-0 text-emerald-400"
                        />
                      )}
                      {isManualIncome ? "Manual income" : "Player payment"}
                    </span>

                    {transaction.payment_method && (
                      <p className="mt-1 text-xs text-zinc-500">
                        {transaction.payment_method}
                      </p>
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <StatusBadge status={transaction.status} />
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums text-emerald-400">
                    {formatCurrency(transaction.amount, currencyCode)}
                  </td>

                  <td className="px-5 py-4">
                    {isManualIncome && canManageIncome ? (
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onEditManualIncome(transaction.id)}
                          title="Edit income"
                          aria-label={`Edit income: ${transaction.description}`}
                          className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                        >
                          <Pencil size={16} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteManualIncome(transaction.id)}
                          title="Delete income"
                          aria-label={`Delete income: ${transaction.description}`}
                          className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400/50"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <span className="block text-right text-xs text-zinc-600">
                        —
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
