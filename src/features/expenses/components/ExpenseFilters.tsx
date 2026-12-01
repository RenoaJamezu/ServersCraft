import { Search, X } from "lucide-react";

type ExpenseFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
};

export default function ExpenseFilters({
  search,
  onSearchChange,
}: ExpenseFiltersProps) {
  return (
    <div className="relative min-w-0 w-full">
      <Search
        size={17}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
      />

      <input
        type="search"
        value={search}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Search expenses..."
        aria-label="Search expenses"
        className="block w-full min-w-0 rounded-lg border border-zinc-800 bg-zinc-900/50 py-2.5 pl-10 pr-10 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
      />

      {search && (
        <button
          type="button"
          onClick={() => onSearchChange("")}
          aria-label="Clear search"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 transition hover:text-white"
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
