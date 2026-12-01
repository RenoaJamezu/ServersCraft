import { Gamepad2, ShieldCheck } from "lucide-react";
import {
  formatMoney,
  getMembershipStatus,
  type PlayerMembership,
  type ServerMembershipInfo,
} from "../utils/membershipHelpers";

type MembershipOverviewProps = {
  player: PlayerMembership;
  server: ServerMembershipInfo;
  today: string;
};

export default function MembershipOverview({
  player,
  server,
  today,
}: MembershipOverviewProps) {
  const membership = getMembershipStatus(player, today);

  const gameAccess = {
    granted: {
      label: "Granted",
      description:
        "Your account has been granted game access by the server owner.",
      style: "text-emerald-400",
    },
    blocked: {
      label: "Blocked",
      description: "Game access has not been granted by the server owner.",
      style: "text-amber-400",
    },
    revoked: {
      label: "Revoked",
      description: "Your game access has been revoked by the server owner.",
      style: "text-red-400",
    },
  }[player.game_access_status];

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm text-zinc-400">Membership status</p>
            <span
              className={`mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${membership.style}`}
            >
              {membership.label}
            </span>
          </div>

          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
            <ShieldCheck size={21} />
          </div>
        </div>

        <p className="mt-4 text-sm text-zinc-400">{membership.description}</p>

        <div className="mt-7 border-t border-zinc-800 pt-6">
          <p className="text-sm text-zinc-500">Monthly membership fee</p>
          <p className="mt-1 text-3xl font-bold tracking-tight text-white">
            {formatMoney(Number(server.monthly_fee), server.currency_code)}
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-zinc-700 bg-zinc-800 text-zinc-300">
          <Gamepad2 size={21} />
        </div>

        <p className="mt-5 text-sm text-zinc-400">Minecraft game access</p>
        <p className={`mt-2 text-lg font-semibold ${gameAccess.style}`}>
          {gameAccess.label}
        </p>
        <p className="mt-2 text-xs leading-5 text-zinc-500">
          {gameAccess.description}
        </p>
      </div>
    </div>
  );
}
