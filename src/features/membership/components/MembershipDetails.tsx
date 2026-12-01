import { CalendarDays, Clock3 } from "lucide-react";
import InfoCard from "./InfoCard";
import {
  formatDate,
  getDaysRemaining,
  type PlayerMembership,
} from "../utils/membershipHelpers";

type MembershipDetailsProps = {
  player: PlayerMembership;
  timezone: string;
  today: string;
};

export default function MembershipDetails({
  player,
  timezone,
  today,
}: MembershipDetailsProps) {
  const daysRemaining = getDaysRemaining(player.paid_through, today);

  return (
    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      <InfoCard
        icon={CalendarDays}
        label="Membership started"
        value={formatDate(player.membership_started_at, timezone)}
      />

      <InfoCard
        icon={CalendarDays}
        label="Next due date"
        value={formatDate(player.paid_through, timezone)}
      />

      <InfoCard
        icon={Clock3}
        label="Days remaining"
        value={
          daysRemaining === null
            ? "—"
            : `${daysRemaining} ${daysRemaining === 1 ? "day" : "days"}`
        }
      />
    </div>
  );
}
