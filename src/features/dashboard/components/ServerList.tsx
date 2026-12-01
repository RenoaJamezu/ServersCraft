import { CircleAlert, LoaderCircle, Plus, Server } from "lucide-react";
import type { ServerRecord } from "../hooks/useServers";
import ServerCard from "./ServerCard";

type ServerListProps = {
  servers: ServerRecord[];
  loading: boolean;
  error: string;
  onRetry: () => void;
  onCreateServer: () => void;
};

export default function ServerList({
  servers,
  loading,
  error,
  onRetry,
  onCreateServer,
}: ServerListProps) {
  if (loading) {
    return (
      <div className="mt-6 flex items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/30 py-16">
        <LoaderCircle size={22} className="animate-spin text-emerald-400" />
        <span className="ml-3 text-sm text-zinc-400">
          Loading your servers...
        </span>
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

        <button
          type="button"
          onClick={onCreateServer}
          disabled
          title="Purchase a plan to unlock server creation"
          className="mt-7 inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-500 opacity-70"
        >
          <Plus size={17} />
          Create your first server
        </button>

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
