import { Link } from "react-router-dom";
import { Server } from "lucide-react";
import type { ServerRecord } from "../hooks/useServers";

type ServerCardProps = {
  server: ServerRecord;
};

function getServerStatusClasses(status: string): string {
  switch (status) {
    case "active":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
    case "suspended":
      return "border-amber-500/20 bg-amber-500/10 text-amber-400";
    default:
      return "border-zinc-700 bg-zinc-800 text-zinc-400";
  }
}

export default function ServerCard({ server }: ServerCardProps) {
  return (
    <Link
      to={`/servers/${server.id}`}
      className="block rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition hover:border-emerald-500/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
          <Server size={21} />
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium capitalize ${getServerStatusClasses(server.status)}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {server.status}
        </span>
      </div>

      <h3 className="mt-5 truncate text-base font-semibold text-zinc-100">
        {server.name}
      </h3>

      <p className="mt-1 truncate text-xs text-zinc-500">
        Owner{" "}
        <span className="font-medium text-zinc-300">
          {server.owner_username}
        </span>
      </p>

      <p className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-zinc-400">
        {server.description || "No description provided."}
      </p>

      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-4 text-xs text-zinc-500">
        <span>{server.currency_code}</span>
        <span>·</span>
        <span>{server.timezone}</span>
        <span>·</span>
        <span>Payments {server.payment_enabled ? "enabled" : "disabled"}</span>
      </div>
    </Link>
  );
}
