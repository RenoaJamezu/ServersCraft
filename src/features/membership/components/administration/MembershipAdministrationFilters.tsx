
import { Search } from "lucide-react";

export type AccountFilter = "all" | "active" | "inactive" | "banned";

export type MembershipFilter =
  | "all"
  | "active"
  | "expired"
  | "pending"
  | "unpaid"
  | "rejected";

export type MembershipExpiryFilter =
  | "all"
  | "expiring"
  | "expired"
  | "lifetime";

export type SubscriptionExpiryFilter = "all" | "expiring" | "none";

type MembershipAdministrationFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  accountFilter: AccountFilter;
  onAccountFilterChange: (value: AccountFilter) => void;
  membershipFilter: MembershipFilter;
  onMembershipFilterChange: (value: MembershipFilter) => void;
  membershipExpiryFilter: MembershipExpiryFilter;
  onMembershipExpiryFilterChange: (value: MembershipExpiryFilter) => void;
  subscriptionExpiryFilter: SubscriptionExpiryFilter;
  onSubscriptionExpiryFilterChange: (
    value: SubscriptionExpiryFilter,
  ) => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none transition focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10";

export default function MembershipAdministrationFilters({
  search,
  onSearchChange,
  accountFilter,
  onAccountFilterChange,
  membershipFilter,
  onMembershipFilterChange,
  membershipExpiryFilter,
  onMembershipExpiryFilterChange,
  subscriptionExpiryFilter,
  onSubscriptionExpiryFilterChange,
}: MembershipAdministrationFiltersProps) {
  return (
    <section aria-label="Filter player memberships" className="space-y-4">
      <div className="relative">
        <Search
          size={17}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          aria-hidden="true"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search Minecraft or Discord username..."
          aria-label="Search players"
          className="h-11 w-full rounded-lg border border-zinc-800 bg-zinc-900/50 pl-10 pr-4 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-zinc-500">
            Account status
          </span>

          <select
            value={accountFilter}
            onChange={(event) =>
              onAccountFilterChange(event.target.value as AccountFilter)
            }
            className={selectClassName}
          >
            <option value="all">All accounts</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="banned">Banned</option>
          </select>
        </label>

        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-zinc-500">
            Membership status
          </span>

          <select
            value={membershipFilter}
            onChange={(event) =>
              onMembershipFilterChange(event.target.value as MembershipFilter)
            }
            className={selectClassName}
          >
            <option value="all">All memberships</option>
            <option value="active">Valid membership</option>
            <option value="expired">Expired</option>
            <option value="pending">Payment pending</option>
            <option value="unpaid">Unpaid</option>
            <option value="rejected">Rejected</option>
          </select>
        </label>

        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-zinc-500">
            Membership expiry
          </span>

          <select
            value={membershipExpiryFilter}
            onChange={(event) =>
              onMembershipExpiryFilterChange(
                event.target.value as MembershipExpiryFilter,
              )
            }
            className={selectClassName}
          >
            <option value="all">All expiry dates</option>
            <option value="expiring">Expiring within 7 days</option>
            <option value="expired">Already expired</option>
            <option value="lifetime">Lifetime membership</option>
          </select>
        </label>

        <label className="min-w-0">
          <span className="mb-1.5 block text-xs font-medium text-zinc-500">
            Subscription expiry
          </span>

          <select
            value={subscriptionExpiryFilter}
            onChange={(event) =>
              onSubscriptionExpiryFilterChange(
                event.target.value as SubscriptionExpiryFilter,
              )
            }
            className={selectClassName}
          >
            <option value="all">All subscriptions</option>
            <option value="expiring">Expiring within 7 days</option>
            <option value="none">No active subscriptions</option>
          </select>
        </label>
      </div>
    </section>
  );
}
