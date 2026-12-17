
import { useEffect, useMemo, useState } from "react";

import Button from "../../../../components/ui/Button";
import type {
  MembershipAdministrationPlayer,
  MembershipAdministrationSubscription,
  MembershipAdministrationWarning,
} from "../../hooks/useMembershipAdministration";
import MembershipPlayerCard from "./MembershipPlayerCard";
import MembershipPlayerDetailsDialog from "./MembershipPlayerDetailsDialog";
import type { MembershipAction } from "./MembershipActionDialog";

const PAGE_SIZE = 8;

type MembershipPlayerListProps = {
  players: MembershipAdministrationPlayer[];
  subscriptions: MembershipAdministrationSubscription[];
  warnings: MembershipAdministrationWarning[];
  totalPlayers: number;
  today: string;
  timezone: string;
  busy: boolean;
  warningBusy: boolean;
  canManage: boolean;
  canViewWarnings: boolean;
  canManageWarnings: boolean;
  onGrantMembership: (player: MembershipAdministrationPlayer) => void;
  onPlayerAction: (
    action: MembershipAction,
    player: MembershipAdministrationPlayer,
  ) => void;
  onIssueWarning: (player: MembershipAdministrationPlayer) => void;
  onDismissWarning: (warningId: string) => void;
  onRemoveWarningEvidence: (evidenceId: string) => Promise<void>;
};

export default function MembershipPlayerList({
  players,
  subscriptions,
  warnings,
  totalPlayers,
  today,
  timezone,
  busy,
  warningBusy,
  canManage,
  canViewWarnings,
  canManageWarnings,
  onGrantMembership,
  onPlayerAction,
  onIssueWarning,
  onDismissWarning,
  onRemoveWarningEvidence,
}: MembershipPlayerListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPlayer, setSelectedPlayer] =
    useState<MembershipAdministrationPlayer | null>(null);

  const playerIds = useMemo(
    () => players.map((player) => player.id).join(","),
    [players],
  );

  const pageCount = Math.max(1, Math.ceil(players.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedPlayers = players.slice(startIndex, startIndex + PAGE_SIZE);

  const firstItem = players.length === 0 ? 0 : startIndex + 1;
  const lastItem = Math.min(startIndex + PAGE_SIZE, players.length);

  const subscriptionsByPlayer = useMemo(() => {
    const grouped = new Map<string, MembershipAdministrationSubscription[]>();

    for (const subscription of subscriptions) {
      const existing = grouped.get(subscription.player_id) ?? [];
      existing.push(subscription);
      grouped.set(subscription.player_id, existing);
    }

    return grouped;
  }, [subscriptions]);

  const warningsByPlayer = useMemo(() => {
    const grouped = new Map<string, MembershipAdministrationWarning[]>();

    for (const warning of warnings) {
      const playerId = warning.player_id_snapshot;
      const existing = grouped.get(playerId) ?? [];
      existing.push(warning);
      grouped.set(playerId, existing);
    }

    return grouped;
  }, [warnings]);

  useEffect(() => {
    setCurrentPage(1);
  }, [playerIds]);

  useEffect(() => {
    if (currentPage > pageCount) {
      setCurrentPage(pageCount);
    }
  }, [currentPage, pageCount]);

  const selectedSubscriptions = selectedPlayer
    ? (subscriptionsByPlayer.get(selectedPlayer.id) ?? [])
    : [];

  const selectedWarnings = selectedPlayer
    ? (warningsByPlayer.get(selectedPlayer.id) ?? [])
    : [];

  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-100">Players</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Showing {firstItem}–{lastItem} of {players.length} filtered
              players
              {totalPlayers !== players.length && ` · ${totalPlayers} total`}
            </p>
          </div>
        </div>

        {players.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 px-4 py-10 text-center">
            <p className="text-sm font-medium text-zinc-300">
              No players found
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Try adjusting your search or filters.
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {paginatedPlayers.map((player) => (
                <MembershipPlayerCard
                  key={player.id}
                  player={player}
                  subscriptions={subscriptionsByPlayer.get(player.id) ?? []}
                  warnings={warningsByPlayer.get(player.id) ?? []}
                  canViewWarnings={canViewWarnings}
                  canManageWarnings={canManageWarnings}
                  today={today}
                  onViewDetails={setSelectedPlayer}
                />
              ))}
            </div>

            {pageCount > 1 && (
              <div className="flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-zinc-500">
                  Showing {firstItem}–{lastItem} of {players.length} players
                  <span className="ml-1 text-zinc-600">
                    (Page {currentPage} of {pageCount})
                  </span>
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(pageCount, page + 1))
                    }
                    disabled={currentPage === pageCount}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {selectedPlayer && (
        <MembershipPlayerDetailsDialog
          player={selectedPlayer}
          subscriptions={selectedSubscriptions}
          warnings={selectedWarnings}
          canViewWarnings={canViewWarnings}
          today={today}
          timezone={timezone}
          busy={busy}
          warningBusy={warningBusy}
          canManage={canManage}
          canManageWarnings={canManageWarnings}
          onClose={() => setSelectedPlayer(null)}
          onGrantMembership={(player) => {
            setSelectedPlayer(null);
            onGrantMembership(player);
          }}
          onAction={(action, player) => {
            setSelectedPlayer(null);
            onPlayerAction(action, player);
          }}
          onIssueWarning={(player) => {
            setSelectedPlayer(null);
            onIssueWarning(player);
          }}
          onDismissWarning={(warningId) => {
            setSelectedPlayer(null);
            onDismissWarning(warningId);
          }}
          onRemoveWarningEvidence={onRemoveWarningEvidence}
        />
      )}
    </>
  );
}
