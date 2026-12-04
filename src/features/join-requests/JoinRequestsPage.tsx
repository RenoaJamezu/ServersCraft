import { Link } from "react-router-dom";
import JoinRequestList from "./components/JoinRequestList";
import JoinRequestStats from "./components/JoinRequestStats";
import { useJoinRequests } from "./hooks/useJoinRequests";
import Skeleton from "../../components/ui/Skeleton";
import PageError from "../../components/ui/PageError";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";

function JoinRequestsPageSkeleton() {
  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-16" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-3 w-2" />
        <Skeleton className="h-3 w-24" />
      </div>

      <section className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <Skeleton className="h-8 w-44 sm:h-9 sm:w-52" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      </section>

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

      <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
        <div className="flex flex-col gap-3 border-b border-zinc-800 p-4">
          <Skeleton className="h-10 w-full rounded-lg sm:max-w-xs" />

          <div className="flex flex-wrap gap-2">
            {["w-20", "w-20", "w-20", "w-28"].map((width, index) => (
              <Skeleton key={index} className={`h-8 ${width} rounded-lg`} />
            ))}
          </div>
        </div>

        <div className="divide-y divide-zinc-800">
          {Array.from({ length: 3 }).map((_, index) => (
            <article key={index} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-3 w-52 max-w-full" />
                </div>

                <Skeleton className="h-6 w-20 rounded-full" />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-4 w-32" />
                </div>

                <div className="space-y-2">
                  <Skeleton className="h-3 w-16" />
                  <Skeleton className="h-4 w-36" />
                </div>
              </div>

              {index !== 1 && (
                <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-950/70 p-3">
                  <Skeleton className="h-3 w-32" />
                  <Skeleton className="mt-3 h-3 w-full" />
                  <Skeleton className="mt-2 h-3 w-3/4" />
                </div>
              )}

              <div className="mt-5 flex justify-end gap-2 border-t border-zinc-800 pt-4">
                <Skeleton className="h-9 w-20 rounded-lg" />
                <Skeleton className="h-9 w-36 rounded-lg" />
              </div>
            </article>
          ))}
        </div>

        <div className="border-t border-zinc-800 px-4 py-3">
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
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-zinc-500"
      >
        <Link to="/dashboard" className="transition-colors hover:text-white">
          Dashboard
        </Link>

        <span aria-hidden="true">/</span>

        <Link
          to={`/servers/${serverId}`}
          className="transition-colors hover:text-white"
        >
          {server.name}
        </Link>

        <span aria-hidden="true">/</span>

        <span aria-current="page" className="text-zinc-300">
          Join Requests
        </span>
      </nav>

      <section>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100 sm:text-3xl">
            Join Requests
          </h1>

          <p className="mt-2 text-sm leading-6 text-zinc-400">
            Review applications from players who want to join your server.
          </p>
        </div>
      </section>

      <JoinRequestStats stats={stats} />

      <JoinRequestList
        requests={requests}
        filteredRequests={filteredRequests}
        processingId={processingId}
        pendingAction={pendingAction}
        rejectionReason={rejectionReason}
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
