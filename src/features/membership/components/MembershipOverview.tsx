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
      className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 text-[11px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}

export default function MembershipOverview({
  player,
  server,
  today,
  payments,
  subscriptionPeriods = [],
}: MembershipOverviewProps) {
  const membership = getMembershipStatus(player, today);

  const paymentById = new Map(payments.map((payment) => [payment.id, payment]));

  // Group all renewal periods belonging to the same subscription offer.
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
    granted: {
      label: "Granted",
      description: "You can access the Minecraft server.",
      style: "text-emerald-300",
      badgeStyle: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
      iconStyle: "text-emerald-400",
    },
    blocked: {
      label: "Blocked",
      description: "Game access has not been granted yet.",
      style: "text-amber-300",
      badgeStyle: "border-amber-400/20 bg-amber-400/10 text-amber-300",
      iconStyle: "text-amber-400",
    },
    revoked: {
      label: "Revoked",
      description: "Your game access has been revoked.",
      style: "text-red-300",
      badgeStyle: "border-red-400/20 bg-red-400/10 text-red-300",
      iconStyle: "text-red-400",
    },
  }[player.game_access_status];

  const cardClassName =
    "min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4";

  return (
    <div className="space-y-3" aria-label="Membership and access overview">
      <div className="grid gap-3 lg:grid-cols-2">
        <article className={cardClassName}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <ShieldCheck
                size={17}
                className="shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <h3 className="truncate text-sm font-medium text-zinc-200">
                Membership
              </h3>
            </div>

            <StatusPill label={membership.label} className={membership.style} />
          </div>

          <p className="mt-3 min-h-10 text-xs leading-5 text-zinc-400">
            {membership.description}
          </p>

          <div className="mt-3 border-t border-zinc-800 pt-3">
            <p className="text-[11px] text-zinc-500">
              {player.membership_is_lifetime
                ? "Membership type"
                : "Monthly membership fee"}
            </p>
            <p className="mt-1 text-base font-semibold text-zinc-100">
              {player.membership_is_lifetime
                ? "Lifetime"
                : formatMoney(Number(server.monthly_fee), server.currency_code)}
            </p>
          </div>
        </article>

        <article className={cardClassName}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <Gamepad2
                size={17}
                className={`shrink-0 ${gameAccess.iconStyle}`}
                aria-hidden="true"
              />
              <h3 className="truncate text-sm font-medium text-zinc-200">
                Game access
              </h3>
            </div>

            <StatusPill
              label={gameAccess.label}
              className={gameAccess.badgeStyle}
            />
          </div>

          <p className="mt-3 min-h-10 text-xs leading-5 text-zinc-400">
            {gameAccess.description}
          </p>

          <div className="mt-3 border-t border-zinc-800 pt-3">
            <p className="text-[11px] text-zinc-500">Minecraft server access</p>
            <p className={`mt-1 text-base font-semibold ${gameAccess.style}`}>
              {gameAccess.label}
            </p>
          </div>
        </article>
      </div>

      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BellRing
            size={17}
            className="shrink-0 text-sky-400"
            aria-hidden="true"
          />
          <h3 className="text-sm font-semibold text-zinc-200">
            Your subscriptions
          </h3>
          <span className="text-xs text-zinc-500">
            ({subscriptions.length})
          </span>
        </div>

        {subscriptions.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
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
                  <div className="flex items-start justify-between gap-3">
                    <h4 className="min-w-0 break-words text-sm font-semibold text-zinc-100">
                      {name}
                    </h4>
                    <StatusPill label={status.label} className={status.style} />
                  </div>

                  <p className="mt-2 text-xs leading-5 text-zinc-400">
                    {status.description}
                  </p>

                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-zinc-800 pt-3">
                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-500">Starts</p>
                      <p className="mt-1 text-sm font-medium text-zinc-200">
                        {formatDate(startsAt, server.timezone)}
                      </p>
                    </div>

                    <div className="min-w-0">
                      <p className="text-[11px] text-zinc-500">Expires</p>
                      <p className="mt-1 text-sm font-medium text-zinc-200">
                        {formatDate(expiresAt, server.timezone)}
                      </p>
                    </div>
                  </div>

                  {daysRemaining !== null && (
                    <p className="mt-3 text-xs text-emerald-400">
                      {daysRemaining} {daysRemaining === 1 ? "day" : "days"}{" "}
                      remaining
                    </p>
                  )}

                  {status.label === "Scheduled" && (
                    <p className="mt-3 text-xs text-sky-400">Not started yet</p>
                  )}
                </article>
              ),
            )}
          </div>
        ) : (
          <div className={cardClassName}>
            <p className="text-sm text-zinc-400">
              You don't have any approved subscriptions yet.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
