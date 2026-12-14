import { Link, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CircleAlert,
  Clock3,
  CreditCard,
  Server,
  Shield,
  Users,
  Wallet,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import Skeleton from "../../components/ui/Skeleton";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import { useServerWorkspace } from "./hooks/useServerWorkspace";

type ServerWorkspaceOutletContext = {
  can: (permission: string) => boolean;
};

const STATUS_STYLES: Record<string, string> = {
  active: "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
  suspended: "border-amber-500/20 bg-amber-500/10 text-amber-400",
  deleted: "border-zinc-700 bg-zinc-800/50 text-zinc-400",
};

const PRIMARY_LINK_CLASS_NAME =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-emerald-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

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

function WorkspaceSkeleton() {
  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} space-y-6`} aria-busy="true">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-32" />
        </div>

        <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-8 w-52 max-w-full" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <Skeleton className="h-7 w-20 rounded-full" />
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <Skeleton className="h-5 w-36" />
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 rounded-xl" />
          ))}
        </div>
      </section>

      <Skeleton className="h-36 rounded-2xl" />
    </div>
  );
}

export default function ServerWorkspacePage() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { can } = useOutletContext<ServerWorkspaceOutletContext>();

  const { server, isStaff, loading, error } = useServerWorkspace(
    serverId,
    user?.id,
  );

  if (loading) {
    return <WorkspaceSkeleton />;
  }

  if (error || !server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 text-center">
          <div
            className="mx-auto flex size-11 items-center justify-center rounded-xl border border-red-500/20 bg-red-500/10 text-red-400"
            aria-hidden="true"
          >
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
  const isStaffMember = !isOwner && isStaff;

  const role = isOwner ? "Owner" : isStaffMember ? "Staff member" : "Player";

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

  const staffDestinationOptions = [
    {
      permission: "staff.view",
      path: "staff",
      title: "Staff workspace",
      description: "View the staff roster and staff information.",
      label: "Open staff",
      icon: Shield,
    },
    {
      permission: "players.view",
      path: "players",
      title: "Players",
      description: "View the players in this server.",
      label: "View players",
      icon: Users,
    },
    {
      permission: "join_requests.view",
      path: "join-requests",
      title: "Join requests",
      description: "Review incoming server applications.",
      label: "View requests",
      icon: Users,
    },
    {
      permission: "payments.view",
      path: "payments",
      title: "Payments",
      description: "View server payment records.",
      label: "View payments",
      icon: CreditCard,
    },
    {
      permission: "income.view",
      path: "transactions",
      title: "Transactions",
      description: "View server income transactions.",
      label: "View transactions",
      icon: Wallet,
    },
    {
      permission: "expenses.view",
      path: "expenses",
      title: "Expenses",
      description: "View server expenses.",
      label: "View expenses",
      icon: Wallet,
    },
    {
      permission: "reports.view",
      path: "reports",
      title: "Reports",
      description: "View server reports.",
      label: "View reports",
      icon: CalendarDays,
    },
    {
      permission: "membership_administration.view",
      path: "memberships",
      title: "Membership administration",
      description: "View and manage membership administration records.",
      label: "View memberships",
      icon: Users,
    },
    {
      permission: "offers.view",
      path: "offers",
      title: "Offers",
      description: "View available server offers.",
      label: "View offers",
      icon: CreditCard,
    },
    {
      permission: "server.settings.view",
      path: "settings",
      title: "Server settings",
      description: "View server configuration.",
      label: "View settings",
      icon: Server,
    },
  ];

  const staffDestination = isStaffMember
    ? staffDestinationOptions.find((option) => can(option.permission))
    : undefined;

  const action = isOwner
    ? {
        path: `/servers/${server.id}/players`,
        title: "Manage your community",
        description: "View and manage the players in your server.",
        label: "Manage players",
        icon: Users,
      }
    : isStaffMember
      ? staffDestination
        ? {
            path: `/servers/${server.id}/${staffDestination.path}`,
            title: staffDestination.title,
            description: staffDestination.description,
            label: staffDestination.label,
            icon: staffDestination.icon,
          }
        : null
      : {
          path: `/servers/${server.id}/membership`,
          title: "Your membership",
          description: "View your membership and server access details.",
          label: "View membership",
          icon: CreditCard,
        };

  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} space-y-7`}>
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
      >
        <Link to="/dashboard" className="transition hover:text-zinc-300">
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

      <header className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 bg-gradient-to-r from-emerald-400/[0.07] via-transparent to-transparent p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                <Server size={21} />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-emerald-400">
                  Server workspace
                </p>

                <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                  {server.name}
                </h1>

                <p className="mt-2 text-xs text-zinc-500">
                  Your role: <span className="text-zinc-300">{role}</span>
                </p>
              </div>
            </div>

            <span
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium capitalize ${statusClass}`}
            >
              <span className="size-1.5 rounded-full bg-current" />
              {server.status}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            About this community
          </p>

          <p className="mt-3 max-w-3xl whitespace-pre-wrap break-words text-sm leading-7 text-zinc-400">
            {server.description || "No server description has been added yet."}
          </p>
        </div>
      </header>

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-zinc-100">
            Server information
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Configuration and details for this server.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {informationItems.map((item) => {
            const Icon = item.icon;

            return (
              <article
                key={item.label}
                className="flex min-w-0 items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-zinc-700 sm:p-5"
              >
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/70 text-emerald-400"
                  aria-hidden="true"
                >
                  <Icon size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-500">
                    {item.label}
                  </p>
                  <p
                    className={`mt-1 break-words text-sm font-semibold tabular-nums ${
                      item.valueClassName ?? "text-zinc-100"
                    }`}
                  >
                    {item.value}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {action ? (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                <action.icon size={18} />
              </div>

              <div className="min-w-0">
                <h2 className="text-base font-semibold text-zinc-100">
                  {action.title}
                </h2>
                <p className="mt-1 text-sm leading-6 text-zinc-500">
                  {action.description}
                </p>
              </div>
            </div>

            <Link to={action.path} className={PRIMARY_LINK_CLASS_NAME}>
              {action.label}
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>
      ) : isStaffMember ? (
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-400">
              <Shield size={18} />
            </div>

            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                Staff workspace
              </h2>
              <p className="mt-1 text-sm leading-6 text-zinc-500">
                You have a staff assignment, but your current role does not
                include access to any management pages. You can still use this
                server overview.
              </p>
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
