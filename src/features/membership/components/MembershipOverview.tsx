
import { BellRing, Gamepad2, ShieldCheck } from "lucide-react";

import {
  formatDate,
  formatMoney,
  getMembershipStatus,
  getSubscriptionStatus,
  getSubscriptionDaysRemaining,
  type MembershipPayment,
  type PlayerMembership,
  type ServerMembershipInfo,
  type SubscriptionPeriod,
} from "../utils/membershipHelpers";

type MembershipOverviewProps = {
  player: PlayerMembership;
  server: ServerMembershipInfo;
  today: string;
  payments: MembershipPayment[];
  subscriptionPeriods?: SubscriptionPeriod[];
};

function StatusPill({
  label,
  className,
}: {
  label: string;
  className: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}

const cardClassName =
  "min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5";

export default function MembershipOverview({
  player,
  server,
  today,
  payments,
  subscriptionPeriods = [],
}: MembershipOverviewProps) {
  const membership = getMembershipStatus(player, today);

  const paymentById = new Map(
    payments.map((payment) => [payment.id, payment]),
  );

  const subscriptionGroups = new Map<
    string,
    {
      offerId: string;
      name: string;
      periods: SubscriptionPeriod[];
    }
  >();

  for (const period of subscriptionPeriods) {
    const payment = paymentById.get(period.payment_id);
    const offerId = period.offer_id;
    const existingGroup = subscriptionGroups.get(offerId);

    if (existingGroup) {
      existingGroup.periods.push(period);
    } else {
      subscriptionGroups.set(offerId, {
        offerId,
        name: payment?.offer_name_snapshot?.trim() || "Subscription",
        periods: [period],
      });
    }
  }

  const subscriptions = [...subscriptionGroups.values()]
    .map((group) => {
      const periods = [...group.periods].sort((a, b) => {
        const dateOrder = a.starts_at.localeCompare(b.starts_at);
        return dateOrder || a.created_at.localeCompare(b.created_at);
      });

      const firstPeriod = periods[0];
      const latestExpiry = periods.reduce(
        (latest, period) =>
          period.expires_at > latest ? period.expires_at : latest,
        firstPeriod.expires_at,
      );

      const status = getSubscriptionStatus(periods, today);

      return {
        offerId: group.offerId,
        name: group.name,
        status,
        startsAt: firstPeriod.starts_at,
        expiresAt: latestExpiry,
        daysRemaining:
          status.label === "Active"
            ? getSubscriptionDaysRemaining(latestExpiry, today)
            : null,
      };
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  const gameAccess = {
    whitelisted: {
      label: "Whitelisted",
      description: "You are whitelisted and can access the Minecraft server.",
      style: "text-emerald-300",
      badgeStyle: "border-emerald-500/20 bg-emerald-500/10 text-emerald-300",
      iconStyle: "text-emerald-400",
    },
    blocked: {
      label: "Blocked",
      description:
        "You do not currently have Minecraft server access.",
      style: "text-amber-300",
      badgeStyle: "border-amber-500/20 bg-amber-500/10 text-amber-300",
      iconStyle: "text-amber-400",
    },
    revoked: {
      label: "Revoked",
      description:
        "Your Minecraft server access has been revoked. Contact the server owner if you think this is a mistake.",
      style: "text-red-300",
      badgeStyle: "border-red-500/20 bg-red-500/10 text-red-300",
      iconStyle: "text-red-400",
    },
  }[player.game_access_status];

  return (
    <div className="space-y-6" aria-label="Membership and access overview">
      <section aria-label="Membership and game access">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-zinc-100">
            Membership and access
          </h3>
          <p className="mt-1 text-sm leading-6 text-zinc-400">
            Check your membership status and Minecraft server access.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <article className={cardClassName}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <ShieldCheck
                  size={17}
                  className="shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <h4 className="truncate text-sm font-semibold text-zinc-100">
                  Membership
                </h4>
              </div>

              <StatusPill
                label={membership.label}
                className={membership.style}
              />
            </div>

            <p className="mt-3 min-h-10 text-sm leading-6 text-zinc-400">
              {membership.description}
            </p>

            <div className="mt-4 border-t border-zinc-800 pt-3">
              <p className="text-xs text-zinc-500">
                {player.membership_is_lifetime
                  ? "Membership type"
                  : "Monthly membership fee"}
              </p>
              <p className="mt-1 text-lg font-semibold text-zinc-100">
                {player.membership_is_lifetime
                  ? "Lifetime"
                  : formatMoney(
                    Number(server.monthly_fee),
                    server.currency_code,
                  )}
              </p>
            </div>
          </article>

          <article className={cardClassName}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                <Gamepad2
                  size={17}
                  className={`shrink-0 ${gameAccess.iconStyle}`}
                  aria-hidden="true"
                />
                <h4 className="truncate text-sm font-semibold text-zinc-100">
                  Game access
                </h4>
              </div>

              <StatusPill
                label={gameAccess.label}
                className={gameAccess.badgeStyle}
              />
            </div>

            <p className="mt-3 min-h-10 text-sm leading-6 text-zinc-400">
              {gameAccess.description}
            </p>

            <div className="mt-4 border-t border-zinc-800 pt-3">
              <p className="text-xs text-zinc-500">
                Minecraft server access
              </p>
              <p className={`mt-1 text-lg font-semibold ${gameAccess.style}`}>
                {gameAccess.label}
              </p>
            </div>
          </article>
        </div>
      </section>

      <section aria-labelledby="subscriptions-heading">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <BellRing
                size={16}
                className="shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <h3
                id="subscriptions-heading"
                className="text-sm font-semibold text-zinc-100"
              >
                Your subscriptions
              </h3>
            </div>
            <p className="mt-1 text-sm leading-6 text-zinc-400">
              View the status and validity periods of your subscriptions.
            </p>
          </div>

          <span className="text-xs tabular-nums text-zinc-500">
            {subscriptions.length}{" "}
            {subscriptions.length === 1 ? "subscription" : "subscriptions"}
          </span>
        </div>

        {subscriptions.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {subscriptions.map(
              ({
                offerId,
                name,
                status,
                startsAt,
                expiresAt,
                daysRemaining,
              }) => (
                <article key={offerId} className={cardClassName}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <h4 className="min-w-0 break-words text-sm font-semibold text-zinc-100">
                      {name}
                    </h4>
                    <StatusPill
                      label={status.label}
                      className={status.style}
                    />
                  </div>

                  <p className="mt-2 text-sm leading-6 text-zinc-400">
                    {status.description}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-3">
                    <div className="min-w-0">
                      <p className="text-xs text-zinc-500">Starts</p>
                      <p className="mt-1 text-sm font-medium text-zinc-200">
                        {formatDate(startsAt, server.timezone)}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-xs text-zinc-500">Expires</p>
                      <p className="mt-1 text-sm font-medium text-zinc-200">
                        {formatDate(expiresAt, server.timezone)}
                      </p>
                    </div>
                  </div>

                  {daysRemaining !== null && (
                    <p className="mt-3 text-xs font-medium text-emerald-400">
                      {daysRemaining} {daysRemaining === 1 ? "day" : "days"}{" "}
                      remaining
                    </p>
                  )}

                  {status.label === "Scheduled" && (
                    <p className="mt-3 text-xs font-medium text-sky-400">
                      Not started yet
                    </p>
                  )}
                </article>
              ),
            )}
          </div>
        ) : (
          <div className={cardClassName}>
            <p className="text-sm font-medium text-zinc-200">
              No subscriptions yet
            </p>
            <p className="mt-1 text-sm leading-6 text-zinc-400">
              You don't have any approved subscriptions for this server.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
