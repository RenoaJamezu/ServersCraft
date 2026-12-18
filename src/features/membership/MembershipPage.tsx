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
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-20" />
        </div>

        <div className="space-y-3">
          <Skeleton className="h-8 w-40 sm:h-9 sm:w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      </div>

      <section>
        <Skeleton className="mb-4 h-4 w-40" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-9 w-9 rounded-lg" />
              </div>
              <Skeleton className="mt-4 h-8 w-24" />
              <Skeleton className="mt-3 h-3 w-40 max-w-full" />
              <Skeleton className="mt-4 h-3 w-28" />
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 space-y-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>

        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="h-3 w-48 max-w-full" />
                </div>
                <Skeleton className="h-6 w-28 rounded-full" />
              </div>
              <Skeleton className="mt-4 h-3 w-full" />
              <Skeleton className="mt-2 h-3 w-4/5" />
              <div className="mt-4 border-t border-zinc-800 pt-3">
                <Skeleton className="h-9 w-32 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      </section>
    </div>
  );
}

function formatWarningDate(value: string, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: timezone,
  }).format(new Date(value));
}

function SectionHeading({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
      {description && (
        <p className="mt-1 text-sm leading-6 text-zinc-400">{description}</p>
      )}
    </div>
  );
}

function formatEvidenceSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function WarningHistory({
  warnings,
  loading,
  error,
  timezone,
  acknowledgingWarningId,
  onAcknowledge,
}: {
  warnings: ReturnType<typeof useMembershipWarnings>["warnings"];
  loading: boolean;
  error: string;
  timezone: string;
  acknowledgingWarningId: string | null;
  onAcknowledge: (warningId: string) => void;
}) {
  return (
    <section>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <AlertTriangle
              size={16}
              aria-hidden="true"
              className="shrink-0 text-amber-400"
            />
            <h2 className="text-base font-semibold text-zinc-100">
              Warning history
            </h2>
          </div>
          <p className="mt-1 text-sm leading-6 text-zinc-400">
            Review warnings issued to you by this server's staff, including any
            attached evidence.
          </p>
        </div>

        {!loading && !error && warnings.length > 0 && (
          <span className="text-xs tabular-nums text-zinc-500">
            {warnings.length} {warnings.length === 1 ? "warning" : "warnings"}
          </span>
        )}
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-28 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-500/20 bg-red-500/5 p-4"
        >
          <h3 className="text-sm font-semibold text-red-400">
            Unable to load warning history
          </h3>
          <p className="mt-1 text-sm leading-6 text-zinc-400">{error}</p>
        </div>
      ) : warnings.length === 0 ? (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 px-5 py-7 text-center">
          <ShieldCheck
            size={22}
            className="mx-auto text-emerald-400"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-medium text-zinc-200">No warnings</p>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            You don't have any recorded warnings for this server.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
          <div className="divide-y divide-zinc-800/70">
            {warnings.map((warning) => {
              const isAcknowledged = Boolean(warning.acknowledged_at);
              const isDismissed = Boolean(warning.dismissed_at);
              const isAcknowledging =
                acknowledgingWarningId === warning.warning_id;

              return (
                <article key={warning.warning_id} className="p-4 sm:p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-semibold text-zinc-100">
                        {warning.reason}
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-zinc-500">
                        Issued {formatWarningDate(warning.created_at, timezone)}
                        {warning.issued_by_username
                          ? ` by ${warning.issued_by_username}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                      {isDismissed && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-400">
                          <Check size={12} aria-hidden="true" />
                          Dismissed
                        </span>
                      )}

                      {isAcknowledged ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
                          <Check size={12} aria-hidden="true" />
                          Acknowledged
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300">
                          <Clock3 size={12} aria-hidden="true" />
                          Awaiting acknowledgment
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                    {warning.description}
                  </p>

                  {warning.evidence.length > 0 && (
                    <div className="mt-5 border-t border-zinc-800 pt-4">
                      <div className="mb-3 flex items-center justify-between gap-3">
                        <h4 className="text-sm font-medium text-zinc-200">
                          Attached evidence
                        </h4>
                        <span className="text-xs text-zinc-500">
                          {warning.evidence.length}{" "}
                          {warning.evidence.length === 1 ? "file" : "files"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {warning.evidence.map((evidence) => (
                          <a
                            key={evidence.evidence_id}
                            href={evidence.signed_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View evidence: ${evidence.file_name}`}
                            className="group min-w-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/50 transition hover:border-emerald-400/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
                          >
                            <div className="aspect-video overflow-hidden bg-zinc-900">
                              <img
                                src={evidence.signed_url}
                                alt={`Evidence attached to warning: ${evidence.file_name}`}
                                loading="lazy"
                                className="size-full object-cover transition duration-200 group-hover:scale-[1.03]"
                              />
                            </div>

                            <div className="p-2.5">
                              <p className="truncate text-xs font-medium text-zinc-300">
                                {evidence.file_name}
                              </p>
                              <p className="mt-1 text-[11px] text-zinc-500">
                                {formatEvidenceSize(evidence.file_size)}
                              </p>
                              <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                                View evidence
                                <ShieldCheck size={12} aria-hidden="true" />
                              </span>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {(isAcknowledged || isDismissed) && (
                    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-zinc-800 pt-3">
                      {isAcknowledged && warning.acknowledged_at && (
                        <p className="text-xs text-zinc-500">
                          Acknowledged{" "}
                          {formatWarningDate(warning.acknowledged_at, timezone)}
                        </p>
                      )}

                      {isDismissed && warning.dismissed_at && (
                        <p className="text-xs text-zinc-500">
                          Dismissed{" "}
                          {formatWarningDate(warning.dismissed_at, timezone)}
                          {warning.dismissed_by_username
                            ? ` by ${warning.dismissed_by_username}`
                            : ""}
                        </p>
                      )}
                    </div>
                  )}

                  {!isAcknowledged && (
                    <div className="mt-4 flex flex-col gap-3 border-t border-zinc-800 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs leading-5 text-zinc-500">
                        Acknowledging confirms you've seen this warning. It
                        doesn't mean you agree with it.
                      </p>

                      <button
                        type="button"
                        disabled={
                          isAcknowledging || acknowledgingWarningId !== null
                        }
                        onClick={() => onAcknowledge(warning.warning_id)}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Check size={16} aria-hidden="true" />
                        {isAcknowledging ? "Acknowledging..." : "Acknowledge"}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export default function MembershipPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const { player, server, payments, subscriptionPeriods, loading, error } =
    useMembership(serverId);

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
          <h2 className="text-sm font-semibold text-red-400">
            {error ? "Unable to load membership" : "Membership unavailable"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-400">
            {error || "Your player membership could not be found."}
          </p>
          <Link
            to="/dashboard"
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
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
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[220px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Membership
          </span>
        </nav>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <ShieldCheck
                size={18}
                aria-hidden="true"
                className="shrink-0 text-emerald-400"
              />
              <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Membership
              </h1>
            </div>
            <p className="mt-2 text-sm leading-7 text-zinc-400">
              View your membership status, Minecraft access, subscriptions, and
              server warnings.
            </p>
          </div>
        </div>
      </div>

      <section>
        <SectionHeading
          title="Membership overview"
          description="Your current membership entitlement and Minecraft server access."
        />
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
        timezone={server.timezone}
        acknowledgingWarningId={acknowledgingWarningId}
        onAcknowledge={acknowledgeWarning}
      />

      <section>
        <SectionHeading
          title="Membership details"
          description="Additional information about your membership period and renewal."
        />
        <MembershipDetails
          player={player}
          timezone={server.timezone}
          today={today}
        />
      </section>
    </div>
  );
}
