import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CircleAlert,
  CreditCard,
  LoaderCircle,
  Users,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useServerWorkspace } from "./hooks/useServerWorkspace";
import Skeleton from "../../components/ui/Skeleton";

const statusStyles: Record<string, string> = {
  active: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  suspended: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  deleted: "border-zinc-700 bg-zinc-800/50 text-zinc-400",
};

export default function ServerWorkspacePage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { server, loading, error } = useServerWorkspace(serverId);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-32" />
        </div>

        {/* Server heading */}
        <section className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Skeleton className="h-9 w-56 max-w-full" />
            <Skeleton className="h-7 w-24 rounded-full" />
          </div>

          {/* Description */}
          <div className="mt-6 max-w-4xl space-y-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </section>

        {/* Primary action */}
        <section className="mt-10 border-t border-zinc-800 pt-6">
          <Skeleton className="h-10 w-36 rounded-lg" />
        </section>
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
    <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>
        <span>/</span>
        <span className="text-zinc-300">{server.name}</span>
      </div>

      {/* Server heading */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="min-w-0 break-words text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            {server.name}
          </h1>

          <span
            className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${statusClass}`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {server.status}
          </span>
        </div>

        {/* Server description */}
        {server.description ? (
          <div className="mt-6 max-w-4xl">
            <h2 className="text-sm font-semibold text-zinc-200">
              About this server
            </h2>

            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-400">
              {server.description}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm leading-6 text-zinc-500">
            Manage your Minecraft community from this workspace.
          </p>
        )}
      </section>

      {/* Primary action */}
      <section className="mt-10 border-t border-zinc-800 pt-6">
        {isOwner ? (
          <Link
            to={`/servers/${server.id}/players`}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            <Users size={17} />
            Manage players
          </Link>
        ) : (
          <Link
            to={`/servers/${server.id}/membership`}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
          >
            <CreditCard size={17} />
            View membership
          </Link>
        )}
      </section>
    </div>
  );
}
