
import { Search, X } from "lucide-react";

import type {
  PaymentStatusFilter,
  TransactionFilter,
} from "../utils/transactionHelpers";

type TransactionFiltersProps = {
  transactionFilter: TransactionFilter;
  onTransactionFilterChange: (value: TransactionFilter) => void;
  statusFilter: PaymentStatusFilter;
  onStatusFilterChange: (value: PaymentStatusFilter) => void;
  search: string;
  onSearchChange: (value: string) => void;
};

const FILTER_OPTIONS: {
  label: string;
  value: TransactionFilter;
}[] = [
    { label: "All transactions", value: "all" },
    { label: "Player payments", value: "player_payment" },
    { label: "Manual income", value: "manual_income" },
  ];

export default function TransactionFilters({
  transactionFilter,
  onTransactionFilterChange,
  statusFilter,
  onStatusFilterChange,
  search,
  onSearchChange,
}: TransactionFiltersProps) {
  return (
    <section aria-label="Filter transactions" className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((option) => {
          const isActive = transactionFilter === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onTransactionFilterChange(option.value)}
              aria-pressed={isActive}
              className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border px-3.5 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${isActive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search transactions..."
            aria-label="Search transactions"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900/50 py-3 pl-10 pr-10 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
          />

          {search && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-500 transition hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          value={statusFilter}
          onChange={(event) =>
            onStatusFilterChange(event.target.value as PaymentStatusFilter)
          }
          disabled={transactionFilter === "manual_income"}
          aria-label="Filter by payment status"
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900/50 px-3.5 py-3 text-sm text-zinc-300 outline-none transition hover:border-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-40 sm:w-52"
        >
          <option value="all">All payment statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
    </section>
  );
}
