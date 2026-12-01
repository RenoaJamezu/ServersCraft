import { ArrowLeft, CircleAlert, LoaderCircle, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import JoinRequestList from "./components/JoinRequestList";
import JoinRequestStats from "./components/JoinRequestStats";
import { useJoinRequests } from "./hooks/useJoinRequests";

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
    confirmReject,
    setConfirmReject,
    loadData,
    filteredRequests,
    stats,
    handleAction,
  } = useJoinRequests();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-zinc-400">
          <LoaderCircle size={21} className="animate-spin text-emerald-400" />
          Loading join requests...
        </div>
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
          Your servers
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
        confirmReject={confirmReject}
        onConfirmRejectChange={setConfirmReject}
        onAction={handleAction}
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />
    </div>
  );
}
