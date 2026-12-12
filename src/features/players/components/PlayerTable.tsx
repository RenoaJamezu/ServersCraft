
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "../../../components/ui";
import { formatDate, type PlayerRecord } from "../utils/playerHelpers";

const PAGE_SIZE = 8;

type PlayerTableProps = {
  players: PlayerRecord[];
  totalPlayers: number;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onAdd: () => void;
  onEdit: (player: PlayerRecord) => void;
  onDelete: (player: PlayerRecord) => void;
};

export default function PlayerTable({
  players,
  totalPlayers,
  canCreate,
  canUpdate,
  canDelete,
  onAdd,
  onEdit,
  onDelete,
}: PlayerTableProps) {
  const [currentPage, setCurrentPage] = useState(1);

  const canManagePlayers = canUpdate || canDelete;
  const totalPages = Math.max(1, Math.ceil(players.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedPlayers = players.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const showingFrom = players.length === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + PAGE_SIZE, players.length);

  function goToPage(page: number) {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }

  const pagination = (
    <div className="flex flex-col gap-3 border-t border-zinc-800 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-zinc-500">
        Showing{" "}
        <span className="font-medium tabular-nums text-zinc-300">
          {showingFrom}–{showingTo}
        </span>{" "}
        of{" "}
        <span className="font-medium tabular-nums text-zinc-300">
          {players.length}
        </span>{" "}
        filtered players
        {players.length !== totalPlayers && (
          <span className="text-zinc-600">
            {" "}
            (out of {totalPlayers} total)
          </span>
        )}
      </p>

      {players.length > PAGE_SIZE && (
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <span className="text-xs tabular-nums text-zinc-500">
            Page {safePage} of {totalPages}
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage === 1}
              aria-label="Previous page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>

            <button
              type="button"
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage === totalPages}
              aria-label="Next page"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (players.length === 0) {
    return (
      <>
        <div className="flex flex-col items-center px-5 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500">
            <Users size={22} aria-hidden="true" />
          </div>

          <h2 className="mt-4 text-sm font-semibold text-zinc-100">
            {totalPlayers === 0 ? "No players yet" : "No matching players"}
          </h2>

          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
            {totalPlayers === 0
              ? canCreate
                ? "Add your first Minecraft player to get started."
                : "There are no players registered on this server yet."
              : "Try adjusting your search to find the player you're looking for."}
          </p>

          {totalPlayers === 0 && canCreate && (
            <Button
              type="button"
              onClick={onAdd}
              leftIcon={<Plus size={16} />}
              className="mt-5"
            >
              Add first player
            </Button>
          )}
        </div>

        {pagination}
      </>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full table-fixed text-left text-sm">
          <colgroup>
            <col className={canManagePlayers ? "w-[20%]" : "w-[22%]"} />
            <col className={canManagePlayers ? "w-[20%]" : "w-[22%]"} />
            <col className={canManagePlayers ? "w-[15%]" : "w-[16%]"} />
            <col className={canManagePlayers ? "w-[30%]" : "w-[40%]"} />
            {canManagePlayers && <col className="w-[15%]" />}
          </colgroup>

          <thead className="bg-zinc-900/70 text-xs uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-5 py-4 font-medium">Minecraft username</th>
              <th className="px-5 py-4 font-medium">Discord username</th>
              <th className="px-5 py-4 font-medium">Joined</th>
              <th className="px-5 py-4 font-medium">Notes</th>
              {canManagePlayers && (
                <th className="px-5 py-4 text-right font-medium">Actions</th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800/70">
            {paginatedPlayers.map((player) => (
              <tr
                key={player.id}
                className="transition-colors hover:bg-zinc-800/30"
              >
                <td className="px-5 py-4">
                  <p
                    className="truncate font-medium text-zinc-100"
                    title={player.minecraft_username}
                  >
                    {player.minecraft_username}
                  </p>
                </td>

                <td className="px-5 py-4">
                  <p
                    className="truncate text-zinc-400"
                    title={player.discord_username || undefined}
                  >
                    {player.discord_username || (
                      <span className="text-zinc-600">—</span>
                    )}
                  </p>
                </td>

                <td className="whitespace-nowrap px-5 py-4 text-zinc-400">
                  {formatDate(player.joined_at)}
                </td>

                <td className="px-5 py-4">
                  <p
                    className="truncate text-zinc-500"
                    title={player.notes || undefined}
                  >
                    {player.notes || "—"}
                  </p>
                </td>

                {canManagePlayers && (
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {canUpdate && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onEdit(player)}
                        >
                          Edit
                        </Button>
                      )}

                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(player)}
                          className="text-red-400 hover:bg-red-400/10 hover:text-red-300"
                          aria-label={`Delete ${player.minecraft_username}`}
                        >
                          <Trash2 size={15} />
                        </Button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>


      <div className="divide-y divide-zinc-800/70 md:hidden">
        {paginatedPlayers.map((player) => (
          <article
            key={player.id}
            className="flex min-w-0 items-start gap-3 p-4 transition-colors hover:bg-zinc-800/20"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-sm font-semibold text-emerald-400">
              {player.minecraft_username.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <p className="truncate text-sm font-semibold text-zinc-100">
                  {player.minecraft_username}
                </p>

                <span className="shrink-0 text-xs text-zinc-600">
                  {formatDate(player.joined_at)}
                </span>
              </div>

              <p className="mt-1 truncate text-xs text-zinc-400">
                {player.discord_username || "No Discord username"}
              </p>

              {player.notes && (
                <p className="mt-3 line-clamp-2 text-xs leading-5 text-zinc-500">
                  {player.notes}
                </p>
              )}

              {canManagePlayers && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-zinc-800/70 pt-3">
                  {canUpdate && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(player)}
                    >
                      Edit player
                    </Button>
                  )}

                  {canDelete && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(player)}
                      className="text-red-400 hover:bg-red-400/10 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                      Delete
                    </Button>
                  )}
                </div>
              )}
            </div>
          </article>
        ))}
      </div>

      {pagination}
    </>
  );
}
