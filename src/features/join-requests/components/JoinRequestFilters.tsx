
import { Search, SlidersHorizontal } from "lucide-react";

import type { StatusFilter } from "../utils/joinRequestHelpers";

type JoinRequestFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
};

const FILTERS: StatusFilter[] = [
  "pending",
  "approved",
  "rejected",
  "all",
];

const FILTER_LABELS: Record<StatusFilter, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
  all: "All requests",
};

export default function JoinRequestFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: JoinRequestFiltersProps) {
  return (
    <div className="space-y-4 border-b border-zinc-800 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal
              size={15}
              className="shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-zinc-100">
              Application directory
            </h2>
          </div>

          <p className="mt-1 text-xs leading-5 text-zinc-500">
            Search applicants or filter applications by status.
          </p>
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search applications..."
            aria-label="Search applications"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 focus:border-emerald-400/50 focus-visible:ring-2 focus-visible:ring-emerald-400/30"
          />
        </div>
      </div>

      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Filter by status"
      >
        {FILTERS.map((status) => {
          const isActive = statusFilter === status;

          return (
            <button
              key={status}
              type="button"
              onClick={() => onStatusFilterChange(status)}
              aria-pressed={isActive}
              className={`whitespace-nowrap rounded-lg border px-3 py-2 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 ${isActive
                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
                  : "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700 hover:bg-zinc-900 hover:text-zinc-100"
                }`}
            >
              {FILTER_LABELS[status]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
