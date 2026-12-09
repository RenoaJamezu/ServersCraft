
import { Link, useParams } from "react-router-dom";
import { AlertTriangle, Check, Clock3, ShieldCheck } from "lucide-react";
import MembershipDetails from "./components/MembershipDetails";
import MembershipOverview from "./components/MembershipOverview";
import { useMembership } from "./hooks/useMembership";
import { useMembershipWarnings } from "./hooks/useMembershipWarnings";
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

function formatWarningDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function WarningHistory({
  warnings,
  loading,
  error,
  acknowledgingWarningId,
  onAcknowledge,
}: {
  warnings: ReturnType<typeof useMembershipWarnings>["warnings"];
  loading: boolean;
  error: string;
  acknowledgingWarningId: string | null;
  onAcknowledge: (warningId: string) => void;
}) {
  return (
    <section className="space-y-3 border-t border-zinc-800 pt-4">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-400" />
        <h2 className="text-sm font-semibold text-zinc-200">
          Warning history
        </h2>
        {warnings.length > 0 && (
          <span className="rounded-full border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
            {warnings.length}
          </span>
        )}
      </div>

      <p className="text-sm leading-6 text-zinc-400">
        Warnings issued to you by the server staff appear here, including
        acknowledged and dismissed warnings.
      </p>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-300"
        >
          Unable to load your warning history: {error}
        </div>
      ) : warnings.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-center">
          <ShieldCheck className="mx-auto h-6 w-6 text-emerald-400" />
          <p className="mt-2 text-sm font-medium text-zinc-200">
            No warnings
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            You don't have any recorded warnings for this server.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {warnings.map((warning) => {
            const isAcknowledged = Boolean(warning.acknowledged_at);
            const isDismissed = Boolean(warning.dismissed_at);
            const isAcknowledging =
              acknowledgingWarningId === warning.warning_id;

            return (
              <article
                key={warning.warning_id}
                className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-zinc-100">
                      {warning.reason}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500">
                      Issued {formatWarningDate(warning.created_at)}
                      {warning.issued_by_username
                        ? ` by ${warning.issued_by_username}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isDismissed && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs text-zinc-400">
                        <Check className="h-3 w-3" />
                        Dismissed
                      </span>
                    )}

                    {isAcknowledged && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300">
                        <Check className="h-3 w-3" />
                        Acknowledged
                      </span>
                    )}

                    {!isAcknowledged && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
                        <Clock3 className="h-3 w-3" />
                        Awaiting acknowledgment
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                  {warning.description}
                </p>

                {isAcknowledged && warning.acknowledged_at && (
                  <p className="mt-3 text-xs text-zinc-500">
                    Acknowledged {formatWarningDate(warning.acknowledged_at)}
                  </p>
                )}

                {isDismissed && warning.dismissed_at && (
                  <p className="mt-1 text-xs text-zinc-500">
                    Dismissed {formatWarningDate(warning.dismissed_at)}
                    {warning.dismissed_by_username
                      ? ` by ${warning.dismissed_by_username}`
                      : ""}
                  </p>
                )}

                {!isAcknowledged && (
                  <div className="mt-4 flex flex-col gap-3 border-t border-zinc-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-5 text-zinc-500">
                      Acknowledgment only confirms that you have seen this
                      warning. It does not mean you agree with it.
                    </p>

                    <button
                      type="button"
                      disabled={isAcknowledging || acknowledgingWarningId !== null}
                      onClick={() => onAcknowledge(warning.warning_id)}
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-3.5 py-2 text-sm font-medium text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                    >
                      <Check className="h-4 w-4" />
                      {isAcknowledging ? "Acknowledging..." : "Acknowledge"}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function MembershipPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    payments,
    subscriptionPeriods,
    loading,
    error,
  } = useMembership(serverId);

  const {
    warnings,
    loading: warningsLoading,
    error: warningsError,
    acknowledgeWarning,
    acknowledgingWarningId,
  } = useMembershipWarnings(serverId, player?.id);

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

      <WarningHistory
        warnings={warnings}
        loading={warningsLoading}
        error={warningsError}
        acknowledgingWarningId={acknowledgingWarningId}
        onAcknowledge={acknowledgeWarning}
      />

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
