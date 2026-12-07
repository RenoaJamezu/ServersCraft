import { Plus, Trash2, Users } from "lucide-react";

import { Button } from "../../../components/ui";
import { formatDate, type PlayerRecord } from "../utils/playerHelpers";

type PlayerTableProps = {
  players: PlayerRecord[];
  totalPlayers: number;
  canDelete: boolean;
  onAdd: () => void;
  onEdit: (player: PlayerRecord) => void;
  onDelete: (player: PlayerRecord) => void;
};

export default function PlayerTable({
  players,
  totalPlayers,
  canDelete,
  onAdd,
  onEdit,
  onDelete,
}: PlayerTableProps) {
  if (players.length === 0) {
    return (
      <>
        <div className="px-5 py-16 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-500">
            <Users size={22} />
          </div>

          <h2 className="mt-4 text-sm font-semibold text-zinc-200">
            {totalPlayers === 0 ? "No players yet" : "No matching players"}
          </h2>

          <p className="mt-2 text-sm text-zinc-500">
            {totalPlayers === 0
              ? "Add your first Minecraft player to get started."
              : "Try changing your search or filters."}
          </p>

          {totalPlayers === 0 && (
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

        <div className="border-t border-zinc-800 px-4 py-3">
          <p className="text-xs text-zinc-500">
            Showing 0 of {totalPlayers} players
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-zinc-900/70 text-xs uppercase tracking-wider text-zinc-500">
            <tr>
              <th className="px-5 py-3.5 font-medium">Minecraft Username</th>
              <th className="px-5 py-3.5 font-medium">Discord Username</th>
              <th className="px-5 py-3.5 font-medium">Joined</th>
              <th className="px-5 py-3.5 font-medium">Notes</th>
              <th className="px-5 py-3.5 text-right font-medium">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800">
            {players.map((player) => (
              <tr key={player.id} className="transition hover:bg-zinc-900/50">
                <td className="px-5 py-4 font-medium text-zinc-100">
                  {player.minecraft_username}
                </td>

                <td className="px-5 py-4 text-zinc-400">
                  {player.discord_username || "—"}
                </td>

                <td className="px-5 py-4 text-zinc-400">
                  {formatDate(player.joined_at)}
                </td>

                <td className="max-w-xs px-5 py-4 text-zinc-500">
                  <p className="truncate">{player.notes || "—"}</p>
                </td>

                <td className="px-5 py-4">
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(player)}
                    >
                      Edit
                    </Button>

                    {canDelete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onDelete(player)}
                        className="hover:bg-red-400/10 hover:text-red-300"
                        aria-label={`Delete ${player.minecraft_username}`}
                      >
                        <Trash2 className="text-red-400" size={15} />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="divide-y divide-zinc-800 md:hidden">
        {players.map((player) => (
          <div key={player.id} className="flex items-start gap-3 p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-sm font-semibold text-emerald-400">
              {player.minecraft_username.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-zinc-100">
                {player.minecraft_username}
              </p>

              <p className="mt-1 truncate text-xs text-zinc-500">
                {player.discord_username || "No Discord username"}
              </p>

              <p className="mt-2 text-xs text-zinc-600">
                Joined {formatDate(player.joined_at)}
              </p>

              {player.notes && (
                <p className="mt-2 line-clamp-2 text-xs text-zinc-500">
                  {player.notes}
                </p>
              )}

              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(player)}
                >
                  Edit player
                </Button>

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
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-zinc-800 px-4 py-3">
        <p className="text-xs text-zinc-500">
          Showing {players.length} of {totalPlayers} players
        </p>
      </div>
    </>
  );
}
