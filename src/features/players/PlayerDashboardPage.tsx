
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  CircleAlert,
  Clock3,
  CreditCard,
  Gamepad2,
  History,
  Package,
  ShieldCheck,
  Store,
} from "lucide-react";

import Skeleton from "../../components/ui/Skeleton";
import { useMembership } from "../membership/hooks/useMembership";
import {
  formatDate,
  formatMoney,
  getActiveSubscriptionPeriod,
  getDaysRemaining,
  getMembershipStatus,
  getSubscriptionDaysRemaining,
  getSubscriptionStatus,
  getTodayInTimezone,
} from "../membership/utils/membershipHelpers";

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <Skeleton className="h-3 w-36" />

      <div className="mt-6 space-y-3 border-b border-zinc-800 pb-6">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-6 w-32" />
            <Skeleton className="mt-3 h-3 w-40 max-w-full" />
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
          <div className="border-b border-zinc-800 px-4 py-4 sm:px-5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="mt-2 h-3 w-48" />
          </div>
          <div className="space-y-4 p-4 sm:p-5">
            {Array.from({ length: 3 }).map((_, index) => (
              <div
                key={index}
                className="flex items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <Skeleton className="h-4 w-40 max-w-full" />
                  <Skeleton className="mt-2 h-3 w-32 max-w-full" />
                </div>
                <Skeleton className="h-8 w-20" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-4 sm:p-5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-2 h-3 w-48" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={`inline-flex max-w-full items-center rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}

function getPlayerStatusStyle(status: string) {
  switch (status) {
    case "active":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-400";
    case "banned":
      return "border-red-400/20 bg-red-400/10 text-red-400";
    default:
      return "border-zinc-700 bg-zinc-800/70 text-zinc-300";
  }
}

function getPaymentStatusStyle(status: string) {
  switch (status) {
    case "approved":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-400";
    case "pending":
      return "border-amber-400/20 bg-amber-400/10 text-amber-400";
    case "rejected":
      return "border-red-400/20 bg-red-400/10 text-red-400";
    default:
      return "border-zinc-700 bg-zinc-800/70 text-zinc-300";
  }
}

function DashboardError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-7xl items-center justify-center px-5 py-10 sm:px-8">
      <div className="w-full max-w-md rounded-xl border border-red-500/20 bg-red-500/5 p-6 text-center sm:p-7">
        <CircleAlert className="mx-auto text-red-400" size={28} />

        <h1 className="mt-4 text-lg font-semibold text-zinc-100">
          Unable to load your dashboard
        </h1>

        <p className="mt-2 text-sm leading-6 text-zinc-400">{message}</p>

        <button
          type="button"
          onClick={onRetry}
          className="mt-6 inline-flex items-center justify-center rounded-lg border border-zinc-700 bg-zinc-900/50 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

function DashboardSectionHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-base font-semibold text-zinc-100">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-zinc-400">{description}</p>
    </div>
  );
}

export default function PlayerDashboardPage() {
  const { serverId } = useParams<{ serverId: string }>();

  const {
    player,
    server,
    payments,
    subscriptionPeriods,
    loading,
    error,
    loadMembership,
  } = useMembership(serverId);

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (error || !player || !server) {
    return (
      <DashboardError
        message={error || "Your player information is currently unavailable."}
        onRetry={() => void loadMembership()}
      />
    );
  }

  const today = getTodayInTimezone(server.timezone);
  const membershipStatus = getMembershipStatus(player, today);
  const subscriptionStatus = getSubscriptionStatus(subscriptionPeriods, today);
  const activeSubscription = getActiveSubscriptionPeriod(
    subscriptionPeriods,
    today,
  );

  const membershipDaysRemaining = getDaysRemaining(player.paid_through, today);

  const subscriptionDaysRemaining = getSubscriptionDaysRemaining(
    activeSubscription?.expires_at ?? null,
    today,
  );

  const pendingPayment = payments.some(
    (payment) => payment.status === "pending",
  );

  const latestPayment = payments[0] ?? null;
  const recentPayments = payments.slice(0, 4);

  const accountStatusLabel =
    player.status.charAt(0).toUpperCase() + player.status.slice(1);

  const gameAccessLabel =
    player.game_access_status === "whitelisted"
      ? "Whitelisted"
      : player.game_access_status === "revoked"
        ? "Revoked"
        : "Blocked";

  const gameAccessStyle =
    player.game_access_status === "whitelisted"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-400"
      : player.game_access_status === "revoked"
        ? "border-red-400/20 bg-red-400/10 text-red-400"
        : "border-amber-400/20 bg-amber-400/10 text-amber-400";

  const gameAccessDescription = (() => {
    switch (player.game_access_reason) {
      case "membership_expired":
        return "Your membership has expired. Renew it to restore Minecraft access.";
      case "owner_revoked":
        return "The server owner has manually removed your Minecraft access.";
      case "player_banned":
        return "Your Minecraft access is revoked because your account is banned.";
      case "legacy_revoked":
        return "Your Minecraft access was previously revoked.";
      default:
        if (player.game_access_status === "whitelisted") {
          return "You can access the Minecraft server.";
        }

        if (player.game_access_status === "revoked") {
          return "Your Minecraft access has been revoked.";
        }

        return "Game access has not been granted yet.";
    }
  })();

  let notice: { title: string; message: string; style: string } | null = null;

  if (player.status === "banned") {
    notice = {
      title: "Your player account is banned",
      message: "Contact the server owner if you believe this is a mistake.",
      style: "border-red-500/20 bg-red-500/5",
    };
  } else if (player.status === "inactive") {
    notice = {
      title: "Your player account is inactive",
      message:
        "Contact the server owner for assistance with restoring your account.",
      style: "border-amber-500/20 bg-amber-500/5",
    };
  } else if (pendingPayment) {
    notice = {
      title: "Payment awaiting approval",
      message: "Your submitted payment is being reviewed by the server owner.",
      style: "border-amber-500/20 bg-amber-500/5",
    };
  } else if (latestPayment?.status === "rejected") {
    notice = {
      title: "Your latest payment was rejected",
      message:
        "Review your payment history for details before submitting another payment.",
      style: "border-red-500/20 bg-red-500/5",
    };
  } else if (
    !player.membership_is_lifetime &&
    membershipStatus.label === "Expired"
  ) {
    notice = {
      title: "Your membership has expired",
      message:
        "Browse the available offers to submit a new membership payment.",
      style: "border-amber-500/20 bg-amber-500/5",
    };
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-200">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-zinc-300">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Overview
          </span>
        </nav>

        <div>
          <div className="flex items-center gap-2">
            <Gamepad2 size={18} className="shrink-0 text-emerald-400" />
            <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
              Welcome, {player.minecraft_username}
            </h1>
          </div>

          <p className="mt-2 text-sm leading-7 text-zinc-400">
            Your player dashboard and server membership overview.
          </p>
        </div>
      </div>

      {notice && (
        <section
          aria-live="polite"
          className={`mt-6 rounded-xl border p-4 sm:p-5 ${notice.style}`}
        >
          <div className="flex items-start gap-3">
            <CircleAlert
              size={19}
              className="mt-0.5 shrink-0 text-zinc-300"
              aria-hidden="true"
            />
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-zinc-100">
                {notice.title}
              </h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                {notice.message}
              </p>
            </div>
          </div>
        </section>
      )}

      <section
        aria-label="Account and membership status"
        className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <ShieldCheck size={16} className="shrink-0" />
            Player account
          </div>

          <div className="mt-4">
            <StatusBadge
              label={accountStatusLabel}
              className={getPlayerStatusStyle(player.status)}
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            Your account status in this server.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <CreditCard size={16} className="shrink-0" />
            Membership
          </div>

          <div className="mt-4">
            <StatusBadge
              label={membershipStatus.label}
              className={membershipStatus.style}
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            {player.membership_is_lifetime
              ? "No membership expiry."
              : player.paid_through
                ? `Paid through ${formatDate(player.paid_through, server.timezone)}`
                : "No approved membership coverage."}
          </p>

          {membershipDaysRemaining !== null && (
            <p className="mt-1 text-xs text-zinc-500">
              {membershipDaysRemaining} day
              {membershipDaysRemaining === 1 ? "" : "s"} remaining
            </p>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Clock3 size={16} className="shrink-0" />
            Subscription
          </div>

          <div className="mt-4">
            <StatusBadge
              label={subscriptionStatus.label}
              className={subscriptionStatus.style}
            />
          </div>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            {activeSubscription
              ? `Expires ${formatDate(activeSubscription.expires_at, server.timezone)}`
              : subscriptionStatus.period
                ? `Last period ended ${formatDate(subscriptionStatus.period.expires_at, server.timezone)}`
                : "No active subscription benefit."}
          </p>

          {subscriptionDaysRemaining !== null && (
            <p className="mt-1 text-xs text-zinc-500">
              {subscriptionDaysRemaining} day
              {subscriptionDaysRemaining === 1 ? "" : "s"} remaining
            </p>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Gamepad2 size={16} className="shrink-0" />
            Minecraft access
          </div>

          <div className="mt-4">
            <StatusBadge label={gameAccessLabel} className={gameAccessStyle} />
          </div>

          <p className="mt-3 text-xs leading-5 text-zinc-500">
            {gameAccessDescription}
          </p>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="min-w-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
          <div className="flex flex-col gap-3 border-b border-zinc-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <DashboardSectionHeading
              title="Recent payments"
              description="Your latest payment submissions."
            />

            <Link
              to={`/servers/${serverId}/payment-history`}
              className="inline-flex w-fit shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-400 transition hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
            >
              View all
              <ArrowRight size={14} />
            </Link>
          </div>

          {recentPayments.length > 0 ? (
            <div className="divide-y divide-zinc-800/70">
              {recentPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-zinc-200">
                      {payment.offer_name_snapshot ||
                        (payment.months_purchased
                          ? `Membership · ${payment.months_purchased} month${payment.months_purchased === 1 ? "" : "s"}`
                          : "Membership payment")}
                    </p>

                    <p className="mt-1 text-xs leading-5 text-zinc-500">
                      {formatDate(
                        payment.created_at.slice(0, 10),
                        server.timezone,
                      )}
                      {" · "}
                      {payment.payment_method}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 sm:shrink-0 sm:justify-end">
                    <span className="text-sm font-semibold tabular-nums text-zinc-200">
                      {formatMoney(
                        Number(payment.amount),
                        server.currency_code,
                      )}
                    </span>

                    <StatusBadge
                      label={
                        payment.status.charAt(0).toUpperCase() +
                        payment.status.slice(1)
                      }
                      className={getPaymentStatusStyle(payment.status)}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-10 text-center sm:px-5">
              <History
                className="mx-auto text-zinc-600"
                size={24}
                aria-hidden="true"
              />
              <p className="mt-3 text-sm font-medium text-zinc-300">
                No payment history yet
              </p>
              <p className="mt-1 text-sm leading-6 text-zinc-500">
                Your submitted payments will appear here.
              </p>
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/30 p-4 sm:p-5">
          <DashboardSectionHeading
            title="Quick links"
            description="Manage your server benefits and payments."
          />

          <div className="mt-5 space-y-3">
            <Link
              to={`/servers/${serverId}/membership`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CreditCard
                  size={18}
                  className="shrink-0 text-zinc-400 transition group-hover:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-200">
                    Membership
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    View your membership details.
                  </p>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-zinc-300"
                aria-hidden="true"
              />
            </Link>

            <Link
              to={`/servers/${serverId}/available-offers`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Store
                  size={18}
                  className="shrink-0 text-zinc-400 transition group-hover:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-200">
                    Available offers
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    Browse server memberships and benefits.
                  </p>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-zinc-300"
                aria-hidden="true"
              />
            </Link>

            <Link
              to={`/servers/${serverId}/purchases`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Package
                  size={18}
                  className="shrink-0 text-zinc-400 transition group-hover:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-200">
                    My purchases
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    Track approved purchases and fulfillment.
                  </p>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-zinc-300"
                aria-hidden="true"
              />
            </Link>

            <Link
              to={`/servers/${serverId}/payment-history`}
              className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3.5 transition hover:border-zinc-700 hover:bg-zinc-800/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <History
                  size={18}
                  className="shrink-0 text-zinc-400 transition group-hover:text-emerald-400"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-200">
                    Payment history
                  </p>
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    Review submissions and receipts.
                  </p>
                </div>
              </div>
              <ArrowRight
                size={16}
                className="shrink-0 text-zinc-500 transition group-hover:translate-x-0.5 group-hover:text-zinc-300"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
