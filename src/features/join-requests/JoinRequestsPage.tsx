import { ArrowLeft, CircleAlert, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import JoinRequestList from "./components/JoinRequestList";
import JoinRequestStats from "./components/JoinRequestStats";
import { useJoinRequests } from "./hooks/useJoinRequests";
import Skeleton from "../../components/ui/Skeleton";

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
    actionError,
    actionSuccess,
    pendingAction,
    rejectionReason,
    setRejectionReason,
    openActionConfirmation,
    cancelActionConfirmation,
    loadData,
    filteredRequests,
    stats,
    handleAction,
  } = useJoinRequests();

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        <div className="flex items-center gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-24" />
        </div>

        <section className="mt-6 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <Skeleton className="h-8 w-44 sm:h-9 sm:w-52" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <Skeleton className="h-10 w-28 rounded-lg" />
        </section>

        <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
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

        <section className="mt-8 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/30">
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
                  <Skeleton className="h-8 w-20 rounded-lg" />
                  <Skeleton className="h-8 w-36 rounded-lg" />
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

  if (error || !server) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-5">
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/50 p-7 text-center">
          <CircleAlert className="mx-auto text-red-400" size={28} />
          <h1 className="mt-4 text-lg font-semibold">
            Unable to load join requests
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {error || "This server is unavailable."}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadData()}
              className="rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              Try again
            </button>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
            >
              <ArrowLeft size={16} />
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
        <Link to="/dashboard" className="hover:text-white">
          Dashboard
        </Link>
        <span>/</span>
        <Link to={`/servers/${serverId}`} className="hover:text-white">
          {server.name}
        </Link>
        <span>/</span>
        <span className="text-zinc-300">Join Requests</span>
      </div>

      <section className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Join Requests
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Review applications from players who want to join your server.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-900"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </section>

      <JoinRequestStats stats={stats} />

      <JoinRequestList
        requests={requests}
        filteredRequests={filteredRequests}
        processingId={processingId}
        actionError={actionError}
        actionSuccess={actionSuccess}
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
