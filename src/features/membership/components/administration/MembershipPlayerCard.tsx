import {
  Ban,
  CalendarClock,
  CheckCircle2,
  Clock3,
  ShieldCheck,
  ShieldOff,
  UserRound,
  Repeat,
} from "lucide-react";

import Button from "../../../../components/ui/Button";
import {
  formatDate,
  getMembershipStatus,
  hasValidMembership,
} from "../../utils/membershipHelpers";
import type {
  MembershipAdministrationPlayer,
  MembershipAdministrationSubscription,
} from "../../hooks/useMembershipAdministration";
import type { MembershipAction } from "./MembershipActionDialog";

type MembershipPlayerCardProps = {
  player: MembershipAdministrationPlayer;
  subscriptions: MembershipAdministrationSubscription[];
  today: string;
  timezone: string;
  busy: boolean;
  canManage: boolean;
  onGrantMembership: (player: MembershipAdministrationPlayer) => void;
  onAction: (
    action: MembershipAction,
    player: MembershipAdministrationPlayer,
  ) => void;
};

function getAccountTone(status: MembershipAdministrationPlayer["status"]) {
  switch (status) {
    case "active":
      return "border-emerald-400/20 bg-emerald-400/10 text-emerald-300";
    case "inactive":
      return "border-amber-400/20 bg-amber-400/10 text-amber-300";
    case "banned":
      return "border-red-400/20 bg-red-400/10 text-red-300";
  }
}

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
      className={`inline-flex w-fit items-center rounded-md border px-2 py-0.5 text-[10px] font-medium leading-4 ${className}`}
    >
      {label}
    </span>
  );
}

function Detail({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-md bg-zinc-800/40 px-2.5 py-2">
      <p className="mb-1 text-[10px] font-medium text-zinc-500">{label}</p>
      {children}
    </div>
  );
}

export default function MembershipPlayerCard({
  player,
  subscriptions,
  today,
  timezone,
  busy,
  canManage,
  onGrantMembership,
  onAction,
}: MembershipPlayerCardProps) {
  const membership = getMembershipStatus(player, today);
  const validMembership = hasValidMembership(player, today);

  const accountLabel =
    player.status === "banned"
      ? "Banned"
      : player.status === "active"
        ? "Active"
        : "Inactive";

  const accessLabel =
    player.game_access_status === "granted"
      ? "Granted"
      : player.game_access_status === "revoked"
        ? "Revoked"
        : "Blocked";

  return (
    <article className="flex h-full min-w-0 flex-col rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 transition-colors hover:border-zinc-700">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800 text-zinc-400">
          <UserRound size={15} aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-zinc-100">
            {player.minecraft_username}
          </h3>
          <p className="truncate text-[11px] text-zinc-500">
            {player.discord_username || "No Discord username"}
          </p>
        </div>

        <StatusBadge
          label={accountLabel}
          className={getAccountTone(player.status)}
        />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Detail label="Membership">
          <StatusBadge label={membership.label} className={membership.style} />
        </Detail>

        <Detail label="Game access">
          <StatusBadge
            label={accessLabel}
            className={getAccessTone(player.game_access_status)}
          />
        </Detail>

        <Detail label="Membership started">
          <p className="truncate text-xs font-medium text-zinc-300">
            {formatDate(player.membership_started_at, timezone)}
          </p>
        </Detail>

        <Detail
          label={player.membership_is_lifetime ? "Expiry" : "Paid through"}
        >
          <p className="truncate text-xs font-medium text-zinc-300">
            {player.membership_is_lifetime
              ? "Lifetime"
              : formatDate(player.paid_through, timezone)}
          </p>
        </Detail>
      </div>

      <div className="mt-3 border-t border-zinc-800 pt-3">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Repeat size={13} className="text-zinc-400" aria-hidden="true" />
            <h4 className="text-xs font-semibold text-zinc-300">
              Current subscriptions
            </h4>
          </div>

          <span className="text-[10px] tabular-nums text-zinc-500">
            {subscriptions.length}
          </span>
        </div>

        {subscriptions.length === 0 ? (
          <p className="rounded-md bg-zinc-800/30 px-2.5 py-2 text-xs text-zinc-500">
            No active subscriptions.
          </p>
        ) : (
          <div className="space-y-2">
            {subscriptions.map((subscription) => (
              <div
                key={subscription.subscription_period_id}
                className="min-w-0 rounded-lg border border-zinc-800 bg-zinc-800/30 p-2.5"
              >
                <p className="break-words text-xs font-medium text-zinc-200">
                  {subscription.offer_name}
                </p>

                <div className="mt-2 grid grid-cols-2 gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] text-zinc-500">Started</p>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-300">
                      {formatDate(subscription.starts_at, timezone)}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] text-zinc-500">Expires</p>
                    <p className="mt-0.5 truncate text-[11px] text-zinc-300">
                      {formatDate(subscription.expires_at, timezone)}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {canManage && (
        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-zinc-800 pt-3">
          {player.game_access_status === "granted" ? (
            <Button
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => onAction("revoke-access", player)}
              disabled={busy}
              leftIcon={<ShieldOff size={13} />}
            >
              Revoke access
            </Button>
          ) : (
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => onAction("grant-access", player)}
              disabled={!validMembership || player.status !== "active" || busy}
              leftIcon={<ShieldCheck size={13} />}
            >
              Grant access
            </Button>
          )}

          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={() => onAction("expire", player)}
            disabled={!validMembership || busy}
            leftIcon={<Clock3 size={13} />}
          >
            Expire
          </Button>

          <Button
            size="sm"
            className="w-full"
            onClick={() => onGrantMembership(player)}
            disabled={player.status === "banned" || busy}
            leftIcon={<CalendarClock size={13} />}
          >
            {validMembership ? "Extend" : "Activate"}
          </Button>

          {player.status === "banned" ? (
            <Button
              size="sm"
              variant="secondary"
              className="w-full"
              onClick={() => onAction("unban", player)}
              disabled={busy}
              leftIcon={<CheckCircle2 size={13} />}
            >
              Unban
            </Button>
          ) : (
            <Button
              size="sm"
              variant="danger"
              className="w-full"
              onClick={() => onAction("ban", player)}
              disabled={busy}
              leftIcon={<Ban size={13} />}
            >
              Ban
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
