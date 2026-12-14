
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileClock,
  Search,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import PageError from "../../components/ui/PageError";
import Skeleton from "../../components/ui/Skeleton";
import AuditLogItem from "./components/AuditLogItem";
import { useAuditLogs } from "./hooks/useAuditLogs";
import { AUDIT_ACTION_OPTIONS } from "./utils/auditLogHelpers";

function AuditLogsPageSkeleton() {
  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} space-y-6`} aria-busy="true">
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-20" />
        </nav>

        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Skeleton className="h-[18px] w-[18px] rounded" />
              <Skeleton className="h-8 w-36 sm:h-9" />
            </div>
            <Skeleton className="mt-3 h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-4 w-24" />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Skeleton className="h-10 w-full sm:flex-1" />
        <Skeleton className="h-10 w-full sm:w-56" />
      </div>

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="border-b border-zinc-800 px-5 py-4">
          <Skeleton className="h-4 w-32" />
        </div>

        {Array.from({ length: 8 }).map((_, index) => (
          <div
            key={index}
            className="space-y-3 border-b border-zinc-800 p-5 last:border-b-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-4 w-3/4 max-w-full" />
            <Skeleton className="h-3 w-48 max-w-full" />
          </div>
        ))}
      </section>
    </div>
  );
}

export default function AuditLogsPage() {
  const { serverId } = useParams<{ serverId: string }>();
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null);

  const {
    server,
    logs,
    total,
    page,
    setPage,
    pageSize,
    totalPages,
    search,
    setSearch,
    action,
    setAction,
    loading,
    error,
    fetching,
  } = useAuditLogs();

  if (loading && !server) {
    return <AuditLogsPageSkeleton />;
  }

  if (error || !server) {
    return (
      <PageError
        title="Unable to load audit logs"
        description={error || "Server information is unavailable."}
        serverId={serverId}
      />
    );
  }

  const firstRecord = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const lastRecord = Math.min(page * pageSize, total);

  const handlePageChange = (nextPage: number) => {
    setPage(Math.max(1, Math.min(totalPages, nextPage)));
    setExpandedLogId(null);
  };

  return (
    <div className={`${NARROW_PAGE_CLASS_NAME} space-y-6`}>
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link to="/dashboard" className="transition hover:text-zinc-300">
            Dashboard
          </Link>
          <span aria-hidden="true">/</span>
          <span className="max-w-[180px] truncate">{server.name}</span>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-zinc-300">
            Audit Logs
          </span>
        </nav>

        <div className="flex flex-col gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileClock
                size={18}
                className="shrink-0 text-emerald-400"
                aria-hidden="true"
              />
              <h1 className="text-2xl font-bold tracking-tight text-zinc-100 sm:text-3xl">
                Audit Logs
              </h1>
            </div>

            <p className="mt-2 text-sm leading-7 text-zinc-400">
              Review important actions and changes made in {server.name}.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-xs text-zinc-500">
            <span
              className={`h-2 w-2 rounded-full ${fetching ? "bg-amber-400" : "bg-emerald-400"
                }`}
              aria-hidden="true"
            />
            {fetching ? "Updating..." : "Read-only history"}
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search audit logs</span>

            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setExpandedLogId(null);
              }}
              placeholder="Search actor, player, action, or record..."
              className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/60 pl-9 pr-3 text-sm text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10"
            />
          </label>

          <label className="w-full sm:w-56">
            <span className="sr-only">Filter by action</span>

            <select
              value={action}
              onChange={(event) => {
                setAction(event.target.value);
                setExpandedLogId(null);
              }}
              className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 text-sm text-zinc-300 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10"
            >
              {AUDIT_ACTION_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-zinc-500">
            {total.toLocaleString()} {total === 1 ? "event" : "events"} found
          </p>
          <p className="text-xs text-zinc-600">Newest events appear first</p>
        </div>
      </section>

      <section
        className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
        aria-busy={fetching}
      >
        {logs.length > 0 ? (
          logs.map((log) => (
            <AuditLogItem
              key={log.id}
              log={log}
              expanded={expandedLogId === log.id}
              onToggle={() =>
                setExpandedLogId((current) =>
                  current === log.id ? null : log.id,
                )
              }
            />
          ))
        ) : (
          <div className="px-5 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900">
              <FileClock
                size={20}
                className="text-zinc-500"
                aria-hidden="true"
              />
            </div>

            <h2 className="mt-4 text-sm font-semibold text-zinc-200">
              No audit events found
            </h2>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-500">
              {search || action !== "all"
                ? "Try changing your search or action filter."
                : "Important actions and changes will appear here when they are recorded."}
            </p>
          </div>
        )}
      </section>

      {totalPages > 1 && (
        <nav
          aria-label="Audit log pagination"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-xs text-zinc-500">
            Showing{" "}
            <span className="font-medium text-zinc-300">
              {firstRecord}–{lastRecord}
            </span>{" "}
            of{" "}
            <span className="font-medium text-zinc-300">
              {total.toLocaleString()}
            </span>{" "}
            events
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(page - 1)}
              disabled={page <= 1 || fetching}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-800 px-3 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} aria-hidden="true" />
              Previous
            </button>

            <span
              className="min-w-[90px] text-center text-xs tabular-nums text-zinc-400"
              aria-live="polite"
            >
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() => handlePageChange(page + 1)}
              disabled={page >= totalPages || fetching}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-800 px-3 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
