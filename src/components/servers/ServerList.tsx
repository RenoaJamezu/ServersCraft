import { CircleAlert, Compass, Plus, Server } from "lucide-react";
import type { ComponentType } from "react";

import ServerCard from "./ServerCard";
import { Button, Skeleton } from "../ui";

import type { ServerRecord as DashboardServerRecord } from "../../features/dashboard/hooks/useServers";
import type { ServerRecord as DiscoverServerRecord } from "../../features/discovery/utils/discoveryHelpers";

type DashboardProps = {
  variant: "dashboard";
  servers: DashboardServerRecord[];
  loading: boolean;
  error: string;
  onRetry: () => void;
};

type DiscoverStatus = {
  label: string;
  disabled: boolean;
  icon: ComponentType<{ size?: number; className?: string }>;
  style: string;
  buttonStyle: string;
};

type DiscoverProps = {
  variant: "discover";
  servers: DiscoverServerRecord[];
  loading: boolean;
  pageError: string;
  search: string;
  getServerStatus: (serverId: string) => DiscoverStatus;
  onViewDetails: (server: DiscoverServerRecord) => void;
  onClearSearch: () => void;
};

type ServerListProps = DashboardProps | DiscoverProps;

function DashboardCardSkeleton() {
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

function DiscoverCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
      <Skeleton className="h-32 w-full rounded-none" />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />

          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>

        <div className="mt-4 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-zinc-800 pt-4">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-5 w-20" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>

        <Skeleton className="mt-5 h-10 w-full rounded-lg" />
      </div>
    </div>
  );
}

function DashboardEmptyState() {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-16 text-center sm:py-20">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-900 text-emerald-400">
        <Server size={29} aria-hidden="true" />
      </div>

      <h3 className="mt-6 text-lg font-semibold">
        Your server workspace starts here
      </h3>

      <p className="mt-2 max-w-md text-sm leading-6 text-zinc-500">
        Join an existing Minecraft community or purchase a ServersCraft plan to
        create your own server workspace.
      </p>

      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
        <Button
          type="button"
          disabled
          title="Purchase a plan to unlock server creation"
          variant="secondary"
          leftIcon={<Plus size={17} />}
        >
          Create your first server
        </Button>

        <a
          href="/discover"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
        >
          <Compass size={17} aria-hidden="true" />
          Discover Servers
        </a>
      </div>

      <p className="mt-5 text-xs text-zinc-600">
        Server creation requires a ServersCraft plan.
      </p>
    </div>
  );
}

function DashboardServerList({
  servers,
  loading,
  error,
  onRetry,
}: DashboardProps) {
  if (loading) {
    return (
      <div
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        aria-label="Loading servers"
        aria-busy="true"
      >
        {Array.from({ length: 3 }).map((_, index) => (
          <DashboardCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5">
        <div className="flex items-start gap-3">
          <CircleAlert
            size={19}
            className="mt-0.5 shrink-0 text-red-400"
            aria-hidden="true"
          />

          <div>
            <p className="text-sm font-medium text-red-300">
              Unable to load servers
            </p>

            <p className="mt-1 text-sm text-red-300/70">{error}</p>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="mt-3 text-red-300 hover:bg-red-500/10 hover:text-red-200"
              onClick={onRetry}
            >
              Try again
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (servers.length === 0) {
    return <DashboardEmptyState />;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {servers.map((server) => (
        <ServerCard key={server.id} variant="dashboard" server={server} />
      ))}
    </div>
  );
}

function DiscoverEmptyState({
  search,
  onClearSearch,
}: {
  search: string;
  onClearSearch: () => void;
}) {
  return (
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
  );
}

function DiscoverServerList({
  servers,
  loading,
  pageError,
  search,
  getServerStatus,
  onViewDetails,
  onClearSearch,
}: DiscoverProps) {
  return (
    <section className="mt-9">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-100">
            Available Communities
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
        <div
          className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          aria-label="Loading public servers"
          aria-busy="true"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <DiscoverCardSkeleton key={index} />
          ))}
        </div>
      ) : servers.length === 0 ? (
        <DiscoverEmptyState search={search} onClearSearch={onClearSearch} />
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {servers.map((server) => (
            <ServerCard
              key={server.server_id}
              variant="discover"
              server={{
                id: server.server_id,
                name: server.name,
                slug: server.slug,
                description: server.description,
                owner_username: server.owner_username,
                currency_code: server.currency_code,
                monthly_fee: server.monthly_fee,
                image_url: server.image_url,
                logo_url: server.logo_url,
              }}
              status={getServerStatus(server.server_id)}
              onViewDetails={() => onViewDetails(server)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default function ServerList(props: ServerListProps) {
  if (props.variant === "dashboard") {
    return <DashboardServerList {...props} />;
  }

  return <DiscoverServerList {...props} />;
}
