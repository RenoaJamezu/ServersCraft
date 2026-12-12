
import { CalendarDays, Clock3 } from "lucide-react";

import {
  formatDate,
  getDaysRemaining,
  getMembershipStatus,
  type PlayerMembership,
} from "../utils/membershipHelpers";

type MembershipDetailsProps = {
  player: PlayerMembership;
  timezone: string;
  today: string;
};

function DetailCard({
  icon: Icon,
  label,
  value,
  valueClassName = "text-zinc-100",
}: {
  icon: typeof CalendarDays;
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <article className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5">
      <div className="flex items-center gap-2">
        <Icon
          size={16}
          className="shrink-0 text-zinc-500"
          aria-hidden="true"
        />
        <p className="text-xs font-medium text-zinc-500">{label}</p>
      </div>

      <p
        className={`mt-3 truncate text-base font-semibold ${valueClassName}`}
        title={value}
      >
        {value}
      </p>
    </article>
  );
}

export default function MembershipDetails({
  player,
  timezone,
  today,
}: MembershipDetailsProps) {
  const isLifetime = player.membership_is_lifetime;

  const daysRemaining = isLifetime
    ? null
    : getDaysRemaining(player.paid_through, today);

  const membershipStatus = getMembershipStatus(player, today);
  const isExpired = membershipStatus.label === "Expired";

  const remainingLabel = isLifetime
    ? "Unlimited"
    : daysRemaining !== null
      ? `${daysRemaining} ${daysRemaining === 1 ? "day" : "days"}`
      : isExpired
        ? "Expired"
        : "—";

  const remainingClassName = isExpired
    ? "text-red-400"
    : "text-zinc-100";

  return (
    <div
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
      aria-label="Membership details"
    >
      <DetailCard
        icon={CalendarDays}
        label="Membership started"
        value={formatDate(player.membership_started_at, timezone)}
      />

      <DetailCard
        icon={CalendarDays}
        label="Paid through"
        value={
          isLifetime
            ? "Lifetime"
            : formatDate(player.paid_through, timezone)
        }
      />

      <DetailCard
        icon={Clock3}
        label="Days remaining"
        value={remainingLabel}
        valueClassName={remainingClassName}
      />
    </div>
  );
}
