
import { Search } from "lucide-react";
import { PAYMENT_FILTERS, type PaymentFilter } from "../utils/paymentHelpers";

type PaymentFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  filter: PaymentFilter;
  onFilterChange: (value: PaymentFilter) => void;
  counts: Record<PaymentFilter, number>;
};

export default function PaymentFilters({
  search,
  onSearchChange,
  filter,
  onFilterChange,
  counts,
}: PaymentFiltersProps) {
  return (
    <div className="space-y-4">
      <div className="relative min-w-0">
        <Search
          size={17}
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search players or payment details..."
          aria-label="Search payment records"
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900/50 py-3 pl-10 pr-4 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-zinc-700 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/10"
        />
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Filter payments">
        {PAYMENT_FILTERS.map((option) => {
          const isActive = filter === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onFilterChange(option.value)}
              aria-pressed={isActive}
              className={`inline-flex items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${isActive
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-zinc-800 bg-zinc-900/40 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                }`}
            >
              {option.label}

              <span
                aria-label={`${counts[option.value]} payments`}
                className={`shrink-0 rounded-md px-1.5 py-0.5 text-xs tabular-nums ${isActive
                    ? "bg-emerald-500/10 text-emerald-300"
                    : "bg-zinc-800 text-zinc-500"
                  }`}
              >
                {counts[option.value]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
