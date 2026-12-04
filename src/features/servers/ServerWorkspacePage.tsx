import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CircleAlert,
  Clock3,
  CreditCard,
  Users,
  Wallet,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import { useServerWorkspace } from "./hooks/useServerWorkspace";

const STATUS_STYLES: Record<string, string> = {
  active: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  suspended: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  deleted: "border-zinc-700 bg-zinc-800/50 text-zinc-400",
};

const PRIMARY_LINK_CLASS_NAME =
  "inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-3.5 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

function formatCreatedDate(date: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeZone: timezone,
    }).format(new Date(date));
  } catch {
    return new Date(date).toLocaleDateString();
  }
}

export default function ServerWorkspacePage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { server, loading, error } = useServerWorkspace(serverId);

  if (loading) {
    return (
      <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-32" />
        </div>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-7 w-48 max-w-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
          <Skeleton className="h-3 w-full max-w-2xl" />
          <Skeleton className="h-3 w-4/5 max-w-xl" />
        </section>

        <section className="space-y-3">
          <Skeleton className="h-4 w-36" />
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-20 rounded-xl" />
            ))}
          </div>
        </section>

        <section className="border-t border-zinc-800 pt-4">
          <Skeleton className="h-9 w-32 rounded-lg" />
        </section>
      </div>
    );
  }

  if (error || !server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900/50 p-5 text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-red-500/10 text-red-400">
            <CircleAlert size={20} />
          </div>

          <h1 className="mt-4 text-base font-semibold text-zinc-100">
            Unable to open server
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>

          <Link to="/dashboard" className={`${PRIMARY_LINK_CLASS_NAME} mt-5`}>
            <ArrowLeft size={15} />
            Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === server.owner_user_id;

  const statusClass =
    STATUS_STYLES[server.status] ??
    "border-zinc-700 bg-zinc-800/50 text-zinc-400";

  const informationItems = [
    {
      label: "Created",
      value: formatCreatedDate(server.created_at, server.timezone),
      icon: CalendarDays,
    },
    {
      label: "Payments",
      value: server.payment_enabled ? "Enabled" : "Disabled",
      valueClassName: server.payment_enabled
        ? "text-emerald-400"
        : "text-zinc-400",
      icon: CreditCard,
    },
    {
      label: "Currency",
      value: server.currency_code,
      icon: Wallet,
    },
    {
      label: "Timezone",
      value: server.timezone,
      icon: Clock3,
    },
  ];

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
      >
        <Link to="/dashboard" className="transition hover:text-zinc-200">
          Dashboard
        </Link>
        <span aria-hidden="true">/</span>
        <span
          aria-current="page"
          className="max-w-[220px] truncate text-zinc-300"
        >
          {server.name}
        </span>
      </nav>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 flex-1 break-words text-xl font-semibold tracking-tight text-zinc-100 sm:text-2xl">
            {server.name}
          </h1>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium capitalize ${statusClass}`}
          >
            <span className="size-1.5 rounded-full bg-current" />
            {server.status}
          </span>
        </div>

        {server.description ? (
          <p className="max-w-3xl whitespace-pre-wrap break-words text-sm leading-6 text-zinc-400">
            {server.description}
          </p>
        ) : (
          <p className="text-sm text-zinc-500">
            Manage your Minecraft community from this workspace.
          </p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-zinc-200">
          Server information
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          {informationItems.map((item) => {
            const Icon = item.icon;

            return (
              <article
                key={item.label}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-3.5"
              >
                <div
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-zinc-800/80 text-zinc-400"
                  aria-hidden="true"
                >
                  <Icon size={16} />
                </div>

                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-zinc-500">
                    {item.label}
                  </p>
                  <p
                    className={`mt-0.5 break-words text-sm font-semibold ${item.valueClassName ?? "text-zinc-100"}`}
                  >
                    {item.value}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-t border-zinc-800 pt-4">
        {isOwner ? (
          <Link
            to={`/servers/${server.id}/players`}
            className={PRIMARY_LINK_CLASS_NAME}
          >
            <Users size={15} />
            Manage players
          </Link>
        ) : (
          <Link
            to={`/servers/${server.id}/membership`}
            className={PRIMARY_LINK_CLASS_NAME}
          >
            <CreditCard size={15} />
            View membership
          </Link>
        )}
      </section>
    </div>
  );
}
