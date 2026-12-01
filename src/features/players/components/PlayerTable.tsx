import { Plus, Users } from "lucide-react";
import {
  formatDate,
  isMembershipExpired,
  statusClasses,
  type PlayerRecord,
} from "../utils/playerHelpers";

type PlayerTableProps = {
  players: PlayerRecord[];
  totalPlayers: number;
  onAdd: () => void;
  onEdit: (player: PlayerRecord) => void;
};

function MembershipBadge({ player }: { player: PlayerRecord }) {
  if (!player.paid_through) {
    return (
      <span className="inline-flex rounded-full border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-400">
        No membership
      </span>
    );
  }

  const expired = isMembershipExpired(player.paid_through);

  return (
    <div>
      <span
        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
          expired
            ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
            : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
        }`}
      >
        {expired ? "Expired" : "Paid"}
      </span>

      <p className="mt-1 text-xs text-zinc-500">
        Through {formatDate(player.paid_through)}
      </p>
    </div>
  );
}

export default function PlayerTable({
  players,
  totalPlayers,
  onAdd,
  onEdit,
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
              : "Try changing your search or status filter."}
          </p>

          {totalPlayers === 0 && (
            <button
              type="button"
              onClick={onAdd}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
            >
              <Plus size={16} />
              Add first player
            </button>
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
              <th className="px-5 py-3.5 font-medium">Player</th>
              <th className="px-5 py-3.5 font-medium">Discord</th>
              <th className="px-5 py-3.5 font-medium">Joined</th>
              <th className="px-5 py-3.5 font-medium">Status</th>
              <th className="px-5 py-3.5 font-medium">Membership</th>
              <th className="px-5 py-3.5 text-right font-medium">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-800">
            {players.map((player) => (
              <tr key={player.id} className="transition hover:bg-zinc-900/50">
                <td className="px-5 py-4">
                  <p className="font-medium text-zinc-100">
                    {player.minecraft_username}
                  </p>

                  {player.notes && (
                    <p className="mt-1 max-w-xs truncate text-xs text-zinc-500">
                      {player.notes}
                    </p>
                  )}
                </td>

                <td className="px-5 py-4 text-zinc-400">
                  {player.discord_username || "—"}
                </td>

                <td className="px-5 py-4 text-zinc-400">
                  {formatDate(player.joined_at)}
                </td>

                <td className="px-5 py-4">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${statusClasses(player.status)}`}
                  >
                    {player.status}
                  </span>
                </td>

                <td className="px-5 py-4">
                  <MembershipBadge player={player} />
                </td>

                <td className="px-5 py-4 text-right">
                  <button
                    type="button"
                    onClick={() => onEdit(player)}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-600 hover:bg-zinc-800 hover:text-white"
                  >
                    Edit
                  </button>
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
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold">
                  {player.minecraft_username}
                </p>

                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize ${statusClasses(player.status)}`}
                >
                  {player.status}
                </span>
              </div>

              <p className="mt-1 truncate text-xs text-zinc-500">
                {player.discord_username || "No Discord username"}
              </p>

              <p className="mt-1 text-xs text-zinc-600">
                Joined {formatDate(player.joined_at)}
              </p>

              <div className="mt-3">
                <MembershipBadge player={player} />
              </div>

              {player.notes && (
                <p className="mt-2 line-clamp-2 text-xs text-zinc-500">
                  {player.notes}
                </p>
              )}

              <button
                type="button"
                onClick={() => onEdit(player)}
                className="mt-3 text-xs font-medium text-emerald-400 transition hover:text-emerald-300"
              >
                Edit player
              </button>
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
