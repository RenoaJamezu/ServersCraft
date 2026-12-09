import { UserRound } from "lucide-react";

import type {
  MembershipAdministrationPlayer,
  MembershipAdministrationSubscription,
} from "../../hooks/useMembershipAdministration";
import type { MembershipAction } from "./MembershipActionDialog";
import MembershipPlayerCard from "./MembershipPlayerCard";

type MembershipPlayerListProps = {
  players: MembershipAdministrationPlayer[];
  subscriptions: MembershipAdministrationSubscription[];
  totalPlayers: number;
  today: string;
  timezone: string;
  busy: boolean;
  canManage: boolean;
  onGrantMembership: (player: MembershipAdministrationPlayer) => void;
  onPlayerAction: (
    action: MembershipAction,
    player: MembershipAdministrationPlayer,
  ) => void;
};

export default function MembershipPlayerList({
  players,
  subscriptions,
  totalPlayers,
  today,
  timezone,
  busy,
  canManage,
  onGrantMembership,
  onPlayerAction,
}: MembershipPlayerListProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Player memberships
          </h2>

          <p className="mt-1 text-sm text-zinc-500">
            {players.length} of {totalPlayers} players
          </p>
        </div>
      </div>

      {players.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/20 px-5 py-12 text-center">
          <UserRound
            size={24}
            className="mx-auto text-zinc-600"
            aria-hidden="true"
          />

          <h3 className="mt-3 font-medium text-zinc-300">
            {totalPlayers === 0 ? "No players yet" : "No matching players"}
          </h3>

          <p className="mt-1 text-sm text-zinc-500">
            {totalPlayers === 0
              ? "Approved players will appear here."
              : "Try changing your search or filters."}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {players.map((player) => (
            <MembershipPlayerCard
              key={player.id}
              player={player}
              subscriptions={subscriptions.filter(
                (subscription) => subscription.player_id === player.id,
              )}
              today={today}
              timezone={timezone}
              busy={busy}
              canManage={canManage}
              onGrantMembership={onGrantMembership}
              onAction={onPlayerAction}
            />
          ))}
        </div>
      )}
    </section>
  );
}
