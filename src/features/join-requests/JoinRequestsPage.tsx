
import { Link } from "react-router-dom";
import { ClipboardList } from "lucide-react";

import JoinRequestList from "./components/JoinRequestList";
import JoinRequestStats from "./components/JoinRequestStats";
import { useJoinRequests } from "./hooks/useJoinRequests";

import Skeleton from "../../components/ui/Skeleton";
import PageError from "../../components/ui/PageError";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";

function JoinRequestsPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME} aria-busy="true">
      <div className="space-y-5 border-b border-zinc-800 pb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-24" />
        </div>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-5 shrink-0 rounded" />
              <Skeleton className="h-8 w-44 sm:h-9 sm:w-52" />
            </div>
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
        </div>
      </div>

      <section
        aria-label="Loading join request statistics"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4 sm:p-5"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-3 h-7 w-12" />
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="flex flex-col gap-3 border-b border-zinc-800 p-4 sm:p-5">
          <Skeleton className="h-10 w-full rounded-lg sm:max-w-xs" />

          <div className="flex flex-wrap gap-2">
            {["w-20", "w-20", "w-20", "w-28"].map((width, index) => (
              <Skeleton key={index} className={`h-8 ${width} rounded-lg`} />
            ))}
          </div>
        </div>

        <div className="divide-y divide-zinc-800/70">
          {Array.from({ length: 3 }).map((_, index) => (
            <article key={index} className="p-4 sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <Skeleton className="h-11 w-11 shrink-0 rounded-xl" />

                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Skeleton className="h-5 w-36" />
                      <Skeleton className="h-6 w-20 rounded-full" />
                    </div>

                    <Skeleton className="h-3 w-52 max-w-full" />
                    <Skeleton className="h-3 w-64 max-w-full" />
                    <Skeleton className="h-3 w-3/4 max-w-full" />
                  </div>
                </div>

                <div className="flex justify-end sm:shrink-0">
                  <Skeleton className="h-9 w-full rounded-lg sm:w-32" />
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="border-t border-zinc-800 px-4 py-3 sm:px-5">
          <Skeleton className="h-3 w-36" />
        </div>
      </section>
    </div>
  );
}

export default function JoinRequestsPage() {
  const {
    serverId,
    server,
    requests,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    processingId,
    pendingAction,
    rejectionReason,
    setRejectionReason,
    openActionConfirmation,
    cancelActionConfirmation,
    filteredRequests,
    stats,
    canApprove,
    canReject,
    handleAction,
  } = useJoinRequests();

  if (loading) {
    return <JoinRequestsPageSkeleton />;
  }

  if (error || !server) {
    return (
      <PageError
        title="Unable to load join requests"
        description={error || "This server is unavailable."}
        serverId={serverId}
      />
    );
  }

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="space-y-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
        >
          <Link
            to="/dashboard"
            className="transition hover:text-zinc-300"
          >
            Dashboard
          </Link>

          <span aria-hidden="true">/</span>

          <Link
            to={`/servers/${server.id}`}
            className="max-w-[220px] truncate transition hover:text-zinc-300"
          >
            {server.name}
          </Link>

          <span aria-hidden="true">/</span>

          <span aria-current="page" className="text-zinc-300">
            Join Requests
          </span>
        </nav>

        <div className="flex flex-col gap-5 border-b border-zinc-800 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <ClipboardList
                size={18}
                aria-hidden="true"
                className="shrink-0 text-emerald-400"
              />

              <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
                Join Requests
              </h1>
            </div>

            <p className="mt-2 text-sm leading-7 text-zinc-400">
              Review player applications, inspect their full answers, and
              manage requests to join {server.name}.
            </p>
          </div>
        </div>
      </div>

      <JoinRequestStats stats={stats} />

      <JoinRequestList
        requests={requests}
        filteredRequests={filteredRequests}
        processingId={processingId}
        pendingAction={pendingAction}
        rejectionReason={rejectionReason}
        canApprove={canApprove}
        canReject={canReject}
        onRejectionReasonChange={setRejectionReason}
        onCancelConfirmation={cancelActionConfirmation}
        onAction={handleAction}
        onOpenConfirmation={openActionConfirmation}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />
    </div>
  );
}
