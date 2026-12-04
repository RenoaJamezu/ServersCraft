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
      <Skeleton className="mt-6 h-8 w-56" />
      <Skeleton className="mt-3 h-4 w-72 max-w-full" />

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5"
          >
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-6 w-32" />
            <Skeleton className="mt-3 h-3 w-40 max-w-full" />
          </div>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="mt-5 h-14 w-full" />
          <Skeleton className="mt-3 h-14 w-full" />
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="mt-5 h-4 w-full" />
          <Skeleton className="mt-3 h-4 w-4/5" />
          <Skeleton className="mt-3 h-4 w-3/5" />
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
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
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
      <div className="flex min-h-[60vh] items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <CircleAlert className="mx-auto text-red-400" size={28} />

          <h1 className="mt-4 text-lg font-semibold">
            Unable to load your dashboard
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "Your player information is currently unavailable."}
          </p>

          <button
            type="button"
            onClick={() => void loadMembership()}
            className="mt-6 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
          >
            Try again
          </button>
        </div>
      </div>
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
    player.game_access_status === "granted"
      ? "Access granted"
      : player.game_access_status === "revoked"
        ? "Access revoked"
        : "Access blocked";

  const gameAccessStyle =
    player.game_access_status === "granted"
      ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-400"
      : player.game_access_status === "revoked"
        ? "border-red-400/20 bg-red-400/10 text-red-400"
        : "border-amber-400/20 bg-amber-400/10 text-amber-400";

  let notice: { title: string; message: string; style: string } | null = null;

  if (player.status === "banned") {
    notice = {
      title: "Your player account is banned",
      message: "Contact the server owner if you believe this is a mistake.",
      style: "border-red-400/20 bg-red-400/5",
    };
  } else if (player.status === "inactive") {
    notice = {
      title: "Your player account is inactive",
      message:
        "Contact the server owner for assistance with restoring your account.",
      style: "border-amber-400/20 bg-amber-400/5",
    };
  } else if (pendingPayment) {
    notice = {
      title: "Payment awaiting approval",
      message: "Your submitted payment is being reviewed by the server owner.",
      style: "border-amber-400/20 bg-amber-400/5",
    };
  } else if (latestPayment?.status === "rejected") {
    notice = {
      title: "Your latest payment was rejected",
      message:
        "Review your payment history for details before submitting another payment.",
      style: "border-red-400/20 bg-red-400/5",
    };
  } else if (
    !player.membership_is_lifetime &&
    membershipStatus.label === "Expired"
  ) {
    notice = {
      title: "Your membership has expired",
      message:
        "Browse the available offers to submit a new membership payment.",
      style: "border-amber-400/20 bg-amber-400/5",
    };
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-white">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-zinc-300">{server.name}</span>
        <span>/</span>
        <span className="text-zinc-300">Overview</span>
      </div>

      <section className="mt-6">
        <p className="text-sm text-zinc-500">{server.name}</p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome, {player.minecraft_username}
        </h1>

        <p className="mt-2 text-sm leading-6 text-zinc-400">
          Your player dashboard and server membership overview.
        </p>
      </section>

      {notice && (
        <section
          className={`mt-6 rounded-xl border p-4 sm:p-5 ${notice.style}`}
        >
          <div className="flex items-start gap-3">
            <CircleAlert size={19} className="mt-0.5 shrink-0 text-zinc-300" />
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">
                {notice.title}
              </h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                {notice.message}
              </p>
            </div>
          </div>
        </section>
      )}

      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <ShieldCheck size={16} />
            Player account
          </div>

          <div className="mt-4">
            <StatusBadge
              label={accountStatusLabel}
              className={getPlayerStatusStyle(player.status)}
            />
          </div>

          <p className="mt-3 text-xs text-zinc-500">
            Your account status in this server.
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <CreditCard size={16} />
            Membership
          </div>

          <div className="mt-4">
            <StatusBadge
              label={membershipStatus.label}
              className={membershipStatus.style}
            />
          </div>

          <p className="mt-3 text-xs text-zinc-500">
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

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Clock3 size={16} />
            Subscription
          </div>

          <div className="mt-4">
            <StatusBadge
              label={subscriptionStatus.label}
              className={subscriptionStatus.style}
            />
          </div>

          <p className="mt-3 text-xs text-zinc-500">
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

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <div className="flex items-center gap-2 text-sm text-zinc-400">
            <Gamepad2 size={16} />
            Minecraft access
          </div>

          <div className="mt-4">
            <StatusBadge label={gameAccessLabel} className={gameAccessStyle} />
          </div>

          <p className="mt-3 text-xs text-zinc-500">
            Managed separately by the server owner.
          </p>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
          <div className="flex items-center justify-between gap-3 border-b border-zinc-800 px-5 py-4">
            <div>
              <h2 className="font-semibold text-zinc-100">Recent payments</h2>
              <p className="mt-1 text-xs text-zinc-500">
                Your latest payment submissions.
              </p>
            </div>

            <Link
              to={`/servers/${serverId}/payment-history`}
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-emerald-400 transition hover:text-emerald-300"
            >
              View all
              <ArrowRight size={14} />
            </Link>
          </div>

          {recentPayments.length > 0 ? (
            <div className="divide-y divide-zinc-800">
              {recentPayments.map((payment) => (
                <div
                  key={payment.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-200">
                      {payment.offer_name_snapshot ||
                        (payment.months_purchased
                          ? `Membership · ${payment.months_purchased} month${payment.months_purchased === 1 ? "" : "s"}`
                          : "Membership payment")}
                    </p>

                    <p className="mt-1 text-xs text-zinc-500">
                      {formatDate(
                        payment.created_at.slice(0, 10),
                        server.timezone,
                      )}
                      {" · "}
                      {payment.payment_method}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-sm font-semibold text-zinc-200">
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
            <div className="px-5 py-10 text-center">
              <History className="mx-auto text-zinc-600" size={24} />
              <p className="mt-3 text-sm font-medium text-zinc-300">
                No payment history yet
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Your submitted payments will appear here.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
          <h2 className="font-semibold text-zinc-100">Quick links</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Manage your server benefits and payments.
          </p>

          <div className="mt-5 space-y-3">
            <Link
              to={`/servers/${serverId}/membership`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-800/60"
            >
              <div className="flex items-center gap-3">
                <CreditCard size={18} className="text-zinc-400" />
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    Membership
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    View your membership details.
                  </p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-500" />
            </Link>

            <Link
              to={`/servers/${serverId}/available-offers`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-800/60"
            >
              <div className="flex items-center gap-3">
                <Store size={18} className="text-zinc-400" />
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    Available offers
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Browse server memberships and benefits.
                  </p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-500" />
            </Link>

            <Link
              to={`/servers/${serverId}/purchases`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-800/60"
            >
              <div className="flex items-center gap-3">
                <Package size={18} className="text-zinc-400" />
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    My purchases
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Track approved offers and fulfillment.
                  </p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-500" />
            </Link>

            <Link
              to={`/servers/${serverId}/payment-history`}
              className="flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/50 p-4 transition hover:border-zinc-700 hover:bg-zinc-800/60"
            >
              <div className="flex items-center gap-3">
                <History size={18} className="text-zinc-400" />
                <div>
                  <p className="text-sm font-medium text-zinc-200">
                    Payment history
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Review submissions and receipts.
                  </p>
                </div>
              </div>
              <ArrowRight size={16} className="text-zinc-500" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
