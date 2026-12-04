import { Link } from "react-router-dom";
import { Server } from "lucide-react";

import { Badge } from "../../../components/ui";
import type { ServerRecord } from "../hooks/useServers";

type ServerCardProps = {
  server: ServerRecord;
};

function getServerStatusVariant(
  status: string,
): "success" | "warning" | "neutral" {
  switch (status) {
    case "active":
      return "success";
    case "suspended":
      return "warning";
    default:
      return "neutral";
  }
}

function getAccessLabel(accessType: ServerRecord["access_type"]): string {
  switch (accessType) {
    case "owner":
      return "Owner";
    case "staff":
      return "Staff";
    case "player":
      return "Player";
    default:
      return "Player";
  }
}

function getAccessVariant(
  accessType: ServerRecord["access_type"],
): "success" | "info" | "neutral" {
  switch (accessType) {
    case "owner":
      return "success";
    case "staff":
      return "info";
    case "player":
      return "neutral";
    default:
      return "neutral";
  }
}

export default function ServerCard({ server }: ServerCardProps) {
  return (
    <Link
      to={`/servers/${server.id}`}
      className="block rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition hover:border-emerald-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
          <Server size={21} aria-hidden="true" />
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Badge
            variant={getAccessVariant(server.access_type)}
            className="capitalize"
          >
            {getAccessLabel(server.access_type)}
          </Badge>

          <Badge
            variant={getServerStatusVariant(server.status)}
            className="capitalize"
            icon={
              <span
                className="h-1.5 w-1.5 rounded-full bg-current"
                aria-hidden="true"
              />
            }
          >
            {server.status}
          </Badge>
        </div>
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
        <span aria-hidden="true">·</span>
        <span>{server.timezone}</span>
        <span aria-hidden="true">·</span>
        <span>Payments {server.payment_enabled ? "enabled" : "disabled"}</span>
      </div>
    </Link>
  );
}
