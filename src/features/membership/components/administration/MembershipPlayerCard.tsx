
import {
  AlertTriangle,
  Eye,
  Repeat,
  UserRound,
} from "lucide-react";

import Button from "../../../../components/ui/Button";
import { getMembershipStatus } from "../../utils/membershipHelpers";
import type {
  MembershipAdministrationPlayer,
  MembershipAdministrationSubscription,
  MembershipAdministrationWarning,
} from "../../hooks/useMembershipAdministration";

type MembershipPlayerCardProps = {
  player: MembershipAdministrationPlayer;
  subscriptions: MembershipAdministrationSubscription[];
  warnings: MembershipAdministrationWarning[];
  canViewWarnings: boolean;
  canManageWarnings: boolean;
  today: string;
  onViewDetails: (player: MembershipAdministrationPlayer) => void;
};

function getAccessTone(
  status: MembershipAdministrationPlayer["game_access_status"],
) {
  switch (status) {
    case "granted":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    case "revoked":
      return "border-red-400/20 bg-red-400/10 text-red-300";
    case "blocked":
      return "border-zinc-700 bg-zinc-800/70 text-zinc-300";
  }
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
      className={`inline-flex w-fit items-center rounded-md border px-2 py-1 text-[10px] font-medium ${className}`}
    >
      {label}
    </span>
  );
}

export default function MembershipPlayerCard({
  player,
  subscriptions,
  warnings,
  canViewWarnings,
  canManageWarnings,
  today,
  onViewDetails,
}: MembershipPlayerCardProps) {
  const membership = getMembershipStatus(player, today);
  const canSeeWarnings = canViewWarnings || canManageWarnings;

  const activeWarnings = warnings.filter(
    (warning) => !warning.dismissed_at,
  ).length;

  const accessLabel =
    player.game_access_status === "granted"
      ? "Granted"
      : player.game_access_status === "revoked"
        ? "Revoked"
        : "Blocked";

  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 transition-colors hover:border-zinc-700 sm:flex-row sm:items-center sm:p-4">
      <div className="flex min-w-0 items-start gap-3 sm:flex-1">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-zinc-700/70 bg-zinc-800 text-zinc-400">
          <UserRound size={17} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-zinc-100">
            {player.minecraft_username}
          </h3>

          <p className="mt-0.5 truncate text-[11px] text-zinc-500">
            {player.discord_username || "No Discord username"}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge
              label={membership.label}
              className={membership.style}
            />
            <StatusBadge
              label={`Access: ${accessLabel}`}
              className={getAccessTone(player.game_access_status)}
            />
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-zinc-500">
            <span className="inline-flex items-center gap-1">
              <Repeat size={12} aria-hidden="true" />
              {subscriptions.length} subscription
              {subscriptions.length === 1 ? "" : "s"}
            </span>

            {canSeeWarnings && (
              <span className="inline-flex items-center gap-1">
                <AlertTriangle
                  size={12}
                  className={
                    activeWarnings > 0 ? "text-amber-400" : "text-zinc-500"
                  }
                  aria-hidden="true"
                />
                {warnings.length} warning
                {warnings.length === 1 ? "" : "s"}
                {activeWarnings > 0 && (
                  <span className="text-amber-400">
                    · {activeWarnings} active
                  </span>
                )}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end sm:shrink-0">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onViewDetails(player)}
          leftIcon={<Eye size={13} />}
        >
          View details
        </Button>
      </div>
    </article>
  );
}
