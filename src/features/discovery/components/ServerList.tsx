import { LoaderCircle, Server } from "lucide-react";
import type { ServerRecord } from "../utils/discoveryHelpers";
import ServerCard from "./ServerCard";

type ServerListProps = {
  servers: ServerRecord[];
  loading: boolean;
  pageError: string;
  search: string;
  getServerStatus: (serverId: string) => {
    label: string;
    disabled: boolean;
    icon: React.ComponentType<{ size?: number; className?: string }>;
    style: string;
    buttonStyle: string;
  };
  onViewDetails: (server: ServerRecord) => void;
  onClearSearch: () => void;
};

export default function ServerList({
  servers,
  loading,
  pageError,
  search,
  getServerStatus,
  onViewDetails,
  onClearSearch,
}: ServerListProps) {
  return (
    <section className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            Available communities
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Browse public servers accepting new members.
          </p>
        </div>

        {!loading && !pageError && (
          <span className="text-xs text-zinc-500">
            {servers.length} {servers.length === 1 ? "server" : "servers"}
            {search.trim() ? " found" : " available"}
          </span>
        )}
      </div>

      {loading ? (
        <div className="mt-6 flex min-h-64 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900/30">
          <LoaderCircle size={22} className="animate-spin text-emerald-400" />
          <span className="ml-3 text-sm text-zinc-400">
            Loading public servers...
          </span>
        </div>
      ) : servers.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center sm:py-20">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-emerald-400">
            <Server size={29} />
          </div>

          <h3 className="mt-6 text-lg font-semibold text-zinc-100">
            {search.trim() ? "No matching servers" : "No public servers yet"}
          </h3>

          <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
            {search.trim()
              ? "We couldn't find a server matching your search. Try a different name or URL."
              : "There are currently no public Minecraft communities available. Check back later."}
          </p>

          {search.trim() && (
            <button
              type="button"
              onClick={onClearSearch}
              className="mt-6 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-400"
            >
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {servers.map((server) => (
            <ServerCard
              key={server.server_id}
              server={server}
              status={getServerStatus(server.server_id)}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      )}
    </section>
  );
}
