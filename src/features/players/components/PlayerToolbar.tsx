import { Search } from "lucide-react";
import type { StatusFilter } from "../utils/playerHelpers";

type PlayerToolbarProps = {
  search: string;
  statusFilter: StatusFilter;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: StatusFilter) => void;
};

export default function PlayerToolbar({
  search,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
}: PlayerToolbarProps) {
  return (
    <div className="flex flex-col gap-3 border-b border-zinc-800 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search
          size={17}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
        />

        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search players..."
          aria-label="Search players"
          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50"
        />
      </div>

      <select
        value={statusFilter}
        onChange={(event) =>
          onStatusFilterChange(event.target.value as StatusFilter)
        }
        aria-label="Filter players by status"
        className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-300 outline-none focus:border-emerald-400/50"
      >
        <option value="all">All players</option>
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
        <option value="banned">Banned</option>
        <option value="expired">Expired membership</option>
      </select>
    </div>
  );
}
