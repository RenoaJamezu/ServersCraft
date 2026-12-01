import { Search } from "lucide-react";
import type { StatusFilter } from "../utils/joinRequestHelpers";

type JoinRequestFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: StatusFilter;
  onStatusFilterChange: (value: StatusFilter) => void;
};

export default function JoinRequestFilters({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: JoinRequestFiltersProps) {
  const filters: StatusFilter[] = ["pending", "approved", "rejected", "all"];

  return (
    <div className="flex flex-col gap-3 border-b border-zinc-800 p-4">
      <div className="relative w-full sm:max-w-xs">
        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
        />
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search applications..."
          aria-label="Search applications"
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {filters.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => onStatusFilterChange(status)}
            className={`rounded-lg border px-3 py-2 text-xs font-medium capitalize transition ${
              statusFilter === status
                ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-400"
                : "border-zinc-800 text-zinc-400 hover:bg-zinc-900 hover:text-white"
            }`}
          >
            {status === "all" ? "All requests" : status}
          </button>
        ))}
      </div>
    </div>
  );
}
