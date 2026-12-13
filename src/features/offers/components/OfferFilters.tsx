
import { Search, X } from "lucide-react";

import { Button, IconButton } from "../../../components/ui";
import type { OfferType } from "../utils/offerHelpers";

export type OfferTypeFilter = "all" | OfferType;
export type OfferStatusFilter = "all" | "active" | "inactive";

type OfferFiltersProps = {
  search: string;
  typeFilter: OfferTypeFilter;
  statusFilter: OfferStatusFilter;
  onSearchChange: (value: string) => void;
  onTypeFilterChange: (value: OfferTypeFilter) => void;
  onStatusFilterChange: (value: OfferStatusFilter) => void;
};

const selectClassName =
  "w-full min-w-0 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2.5 text-sm text-zinc-200 outline-none transition hover:border-zinc-700 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 focus-visible:ring-2 focus-visible:ring-emerald-400/30 lg:w-auto";

export default function OfferFilters({
  search,
  typeFilter,
  statusFilter,
  onSearchChange,
  onTypeFilterChange,
  onStatusFilterChange,
}: OfferFiltersProps) {
  const hasFilters =
    search.trim().length > 0 || typeFilter !== "all" || statusFilter !== "all";

  function clearFilters() {
    onSearchChange("");
    onTypeFilterChange("all");
    onStatusFilterChange("all");
  }

  return (
    <section
      aria-label="Filter offers"
      className="flex min-w-0 flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3 sm:p-4"
    >
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search offers..."
            aria-label="Search offers"
            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 py-2.5 pl-9 pr-9 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-zinc-700 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/10 focus-visible:ring-2 focus-visible:ring-emerald-400/30"
          />

          {search && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <IconButton
                icon={<X size={15} />}
                label="Clear search"
                variant="ghost"
                size="sm"
                onClick={() => onSearchChange("")}
              />
            </div>
          )}
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 lg:flex">
          <select
            value={typeFilter}
            onChange={(event) =>
              onTypeFilterChange(event.target.value as OfferTypeFilter)
            }
            aria-label="Filter by offer type"
            className={selectClassName}
          >
            <option value="all">All types</option>
            <option value="membership">Membership</option>
            <option value="perk">Perks</option>
            <option value="product">Products</option>
            <option value="subscription">Subscriptions</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) =>
              onStatusFilterChange(event.target.value as OfferStatusFilter)
            }
            aria-label="Filter by offer status"
            className={selectClassName}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      {hasFilters && (
        <div className="flex justify-end border-t border-zinc-800/70 pt-3">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<X size={13} />}
            onClick={clearFilters}
          >
            Clear filters
          </Button>
        </div>
      )}
    </section>
  );
}
