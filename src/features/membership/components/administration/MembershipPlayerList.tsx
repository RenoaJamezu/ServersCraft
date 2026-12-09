
import { useEffect, useState } from "react";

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
}: MembershipPlayerListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPlayer, setSelectedPlayer] =
    useState<MembershipAdministrationPlayer | null>(null);

  const pageCount = Math.max(1, Math.ceil(players.length / PAGE_SIZE));
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedPlayers = players.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const firstItem = players.length === 0 ? 0 : startIndex + 1;
  const lastItem = Math.min(startIndex + PAGE_SIZE, players.length);

  useEffect(() => {
    setCurrentPage(1);
  }, [players]);

  useEffect(() => {
    if (currentPage > pageCount) {
      setCurrentPage(pageCount);
    }
  }, [currentPage, pageCount]);

  const selectedSubscriptions = selectedPlayer
    ? subscriptions.filter(
      (subscription) => subscription.player_id === selectedPlayer.id,
    )
    : [];

  const selectedWarnings = selectedPlayer
    ? warnings.filter(
      (warning) =>
        warning.player_id_snapshot === selectedPlayer.id,
    )
    : [];

  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Players
            </h2>
            <p className="mt-1 text-xs text-zinc-500">
              Showing {firstItem}–{lastItem} of {players.length} filtered
              players
              {totalPlayers !== players.length &&
                ` · ${totalPlayers} total`}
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
              {paginatedPlayers.map((player) => {
                const playerSubscriptions = subscriptions.filter(
                  (subscription) => subscription.player_id === player.id,
                );

                const playerWarnings = warnings.filter(
                  (warning) =>
                    warning.player_id_snapshot === player.id,
                );

                return (
                  <MembershipPlayerCard
                    key={player.id}
                    player={player}
                    subscriptions={playerSubscriptions}
                    warnings={playerWarnings}
                    canViewWarnings={canViewWarnings}
                    canManageWarnings={canManageWarnings}
                    today={today}
                    onViewDetails={setSelectedPlayer}
                  />
                );
              })}
            </div>

            {pageCount > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 pt-4">
                <p className="text-xs text-zinc-500">
                  Page {currentPage} of {pageCount}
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
                      setCurrentPage((page) =>
                        Math.min(pageCount, page + 1),
                      )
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

        />
      )}
    </>
  );
}
