import { CircleAlert, Compass, Plus, Server } from "lucide-react";
import type { ServerRecord } from "../hooks/useServers";
import ServerCard from "./ServerCard";
import Skeleton from "../../../components/ui/Skeleton";

type ServerListProps = {
  servers: ServerRecord[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onCreateServer: () => void;
};

function ServerCardSkeleton() {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <Skeleton className="h-6 w-20 rounded-full" />
      </div>

      <Skeleton className="mt-5 h-5 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/2" />

      <div className="mt-3 space-y-2">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-zinc-800 pt-4">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-3 w-28" />
      </div>
    </div>
  );
}

export default function ServerList({
  servers,
  loading,
  error,
  onRetry,
  onCreateServer,
}: ServerListProps) {
  if (loading) {
    return (
      <div
        className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        aria-label="Loading servers"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <ServerCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-5">
        <div className="flex items-start gap-3">
          <CircleAlert size={19} className="mt-0.5 shrink-0 text-red-400" />
          <div>
            <p className="text-sm font-medium text-red-300">
              Unable to load servers
            </p>
            <p className="mt-1 text-sm text-red-300/70">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 text-sm font-medium text-red-300 underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (servers.length === 0) {
    return (
      <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center sm:py-20">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-emerald-400">
          <Server size={29} />
        </div>

        <h3 className="mt-6 text-lg font-semibold">
          Your server workspace starts here
        </h3>

        <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
          Join an existing Minecraft community or purchase a ServersCraft plan
          to create your own server workspace.
        </p>

        <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onCreateServer}
            disabled
            title="Purchase a plan to unlock server creation"
            className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-500 opacity-70"
          >
            <Plus size={17} />
            Create your first server
          </button>

          <a
            href="/discover"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Compass size={17} />
            Discover servers
          </a>
        </div>

        <p className="mt-5 text-xs text-zinc-600">
          Server creation requires a ServersCraft plan.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {servers.map((server) => (
        <ServerCard key={server.id} server={server} />
      ))}
    </div>
  );
}
