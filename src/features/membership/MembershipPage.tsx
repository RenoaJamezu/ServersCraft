import { Link, useParams } from "react-router-dom";
import MembershipDetails from "./components/MembershipDetails";
import MembershipOverview from "./components/MembershipOverview";
import { useMembership } from "./hooks/useMembership";
import { getTodayInTimezone } from "./utils/membershipHelpers";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";

function MembershipPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-20" />
        </div>

        <div className="border-b border-zinc-800 pb-4">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="mt-2 h-3 w-full max-w-sm" />
        </div>
      </div>

      <section className="space-y-3">
        <Skeleton className="h-4 w-36" />

        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-7 w-7 rounded-lg" />
              </div>
              <Skeleton className="mt-3 h-5 w-24" />
              <Skeleton className="mt-2 h-3 w-full max-w-40" />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3 border-t border-zinc-800 pt-4">
        <Skeleton className="h-4 w-32" />

        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
            >
              <Skeleton className="h-3 w-28" />
              <Skeleton className="mt-2 h-6 w-32" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default function MembershipPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const { player, server, payments, subscriptionPeriods, loading, error } =
    useMembership(serverId);

  if (loading) {
    return <MembershipPageSkeleton />;
  }

  if (error || !server || !player) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-5xl items-center justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="font-semibold text-red-400">
            {error ? "Unable to load membership" : "Membership unavailable"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Your player membership could not be found."}
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const today = getTodayInTimezone(server.timezone);

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <header className="space-y-3">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[180px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Membership
          </span>
        </nav>

        <div className="border-b border-zinc-800 pb-4">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">
            Membership
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Your membership, subscriptions, and game access.
          </p>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-200">Overview</h2>

        <MembershipOverview
          player={player}
          server={server}
          today={today}
          payments={payments}
          subscriptionPeriods={subscriptionPeriods}
        />
      </section>

      <section className="space-y-3 border-t border-zinc-800 pt-4">
        <h2 className="text-sm font-semibold text-zinc-200">
          Membership details
        </h2>

        <MembershipDetails
          player={player}
          timezone={server.timezone}
          today={today}
        />
      </section>
    </div>
  );
}
