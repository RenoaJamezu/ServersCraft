
import { useEffect, useState } from "react";
import {
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
  Wallet,
} from "lucide-react";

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

const PAGE_SIZE = 8;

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
  const [page, setPage] = useState(1);

  const totalPages = Math.ceil(transactions.length / PAGE_SIZE);
  const safePage = Math.min(page, Math.max(totalPages, 1));
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedTransactions = transactions.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  useEffect(() => {
    if (page !== safePage) {
      setPage(safePage);
    }
  }, [page, safePage]);

  if (transactions.length === 0) {
    return (
      <section
        aria-label="Transaction results"
        className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-14 text-center"
      >
        <div
          aria-hidden="true"
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950/50 text-zinc-500"
        >
          <Wallet size={21} />
        </div>

        <h3 className="mt-4 text-base font-semibold text-zinc-100">
          No transactions found
        </h3>

        <p className="mt-1 text-sm leading-6 text-zinc-500">
          Transactions matching your filters will appear here.
        </p>
      </section>
    );
  }

  const firstItem = startIndex + 1;
  const lastItem = Math.min(startIndex + PAGE_SIZE, transactions.length);

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[850px] table-fixed text-left">
          <caption className="sr-only">Transaction history</caption>

          <colgroup>
            {canManageIncome ? (
              <>
                <col className="w-[25%]" />
                <col className="w-[17%]" />
                <col className="w-[17%]" />
                <col className="w-[14%]" />
                <col className="w-[15%]" />
                <col className="w-[12%]" />
              </>
            ) : (
              <>
                <col className="w-[28%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
                <col className="w-[15%]" />
                <col className="w-[21%]" />
              </>
            )}
          </colgroup>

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
              {canManageIncome && (
                <th
                  scope="col"
                  className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wider text-zinc-500"
                >
                  Actions
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70">
            {paginatedTransactions.map((transaction) => {
              const isManualIncome = transaction.type === "manual_income";

              return (
                <tr
                  key={`${transaction.type}-${transaction.id}`}
                  className="transition-colors hover:bg-zinc-800/20"
                >
                  <td className="min-w-0 px-5 py-4">
                    <p
                      title={transaction.description}
                      className="truncate text-sm font-medium text-zinc-200"
                    >
                      {transaction.description}
                    </p>

                    {transaction.player_username && (
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {transaction.player_username}
                        {transaction.months_purchased
                          ? ` · ${transaction.months_purchased} month${transaction.months_purchased === 1 ? "" : "s"}`
                          : ""}
                      </p>
                    )}

                    {transaction.notes && (
                      <p
                        title={transaction.notes}
                        className="mt-1 truncate text-xs text-zinc-500"
                      >
                        {transaction.notes}
                      </p>
                    )}
                  </td>

                  <td
                    title={formatTransactionDate(transaction.date, timezone)}
                    className="truncate whitespace-nowrap px-5 py-4 text-sm text-zinc-400"
                  >
                    {formatTransactionDate(transaction.date, timezone)}
                  </td>

                  <td className="min-w-0 px-5 py-4">
                    <span className="inline-flex max-w-full items-center gap-2 text-sm text-zinc-300">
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
                      <span className="truncate">
                        {isManualIncome ? "Manual income" : "Player payment"}
                      </span>
                    </span>

                    {transaction.payment_method && (
                      <p
                        title={transaction.payment_method}
                        className="mt-1 truncate text-xs text-zinc-500"
                      >
                        {transaction.payment_method}
                      </p>
                    )}
                  </td>

                  <td className="min-w-0 px-5 py-4">
                    <StatusBadge status={transaction.status} />
                  </td>

                  <td className="whitespace-nowrap px-5 py-4 text-right text-sm font-semibold tabular-nums text-emerald-400">
                    {formatCurrency(transaction.amount, currencyCode)}
                  </td>

                  {canManageIncome && (
                    <td className="px-5 py-4">
                      {isManualIncome ? (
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
                            onClick={() =>
                              onDeleteManualIncome(transaction.id)
                            }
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
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col gap-3 border-t border-zinc-800 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-zinc-500">
            Showing{" "}
            <span className="font-medium tabular-nums text-zinc-300">
              {firstItem}–{lastItem}
            </span>{" "}
            of{" "}
            <span className="font-medium tabular-nums text-zinc-300">
              {transactions.length}
            </span>{" "}
            transactions
          </p>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={safePage === 1}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Previous
            </button>

            <span
              aria-live="polite"
              className="min-w-[76px] text-center text-xs tabular-nums text-zinc-500"
            >
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={safePage === totalPages}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
