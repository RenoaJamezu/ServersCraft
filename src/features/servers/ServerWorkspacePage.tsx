import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CircleAlert, LoaderCircle, CreditCard } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useServerWorkspace } from "./hooks/useServerWorkspace";
import ServerOverview from "./components/ServerOverview";
import WorkspaceReadyCard from "./components/WorkspaceReadyCard";

const statusStyles: Record<string, string> = {
  active: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  suspended: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  deleted: "border-zinc-700 bg-zinc-800/50 text-zinc-400",
};

function PlayerMembershipCard({ serverId }: { serverId: string }) {
  return (
    <section className="mt-8 rounded-xl border border-zinc-800 bg-zinc-900/30 p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400">
          <CreditCard size={20} />
        </div>

        <div>
          <h2 className="text-sm font-semibold text-zinc-100">
            Your membership
          </h2>

          <p className="mt-1 text-sm leading-6 text-zinc-500">
            View your membership status, check your payment history, and submit
            membership payments for this server.
          </p>

          <Link
            to={`/servers/${serverId}/membership`}
            className="mt-4 inline-flex items-center text-sm font-medium text-emerald-400 transition hover:text-emerald-300"
          >
            View membership
            <span className="ml-2" aria-hidden="true">
              →
            </span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function ServerWorkspacePage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { server, loading, error } = useServerWorkspace(serverId);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <LoaderCircle size={21} className="animate-spin text-emerald-400" />
          Loading server workspace...
        </div>
      </div>
    );
  }

  if (error || !server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
            <CircleAlert size={24} />
          </div>

          <h1 className="mt-5 text-lg font-semibold">Unable to open server</h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>

          <Link
            to="/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            <ArrowLeft size={16} />
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === server.owner_user_id;

  const statusClass =
    statusStyles[server.status] ??
    "border-zinc-700 bg-zinc-800/50 text-zinc-400";

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <section>
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          <Link to="/dashboard" className="transition hover:text-white">
            Your servers
          </Link>
          <span>/</span>
          <span className="text-zinc-300">{server.name}</span>
        </div>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {server.name}
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              {server.description ||
                "Manage your Minecraft community from this workspace."}
            </p>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${statusClass}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {server.status}
          </span>
        </div>
      </section>

      <ServerOverview server={server} />

      {isOwner ? (
        <WorkspaceReadyCard serverId={server.id} />
      ) : (
        <PlayerMembershipCard serverId={server.id} />
      )}

      <footer className="mt-12 border-t border-zinc-800 pt-6">
        <p className="text-center text-xs text-zinc-600">
          ServersCraft · {server.name}
        </p>
      </footer>
    </div>
  );
}
