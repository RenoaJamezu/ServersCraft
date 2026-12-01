import { AlertCircle, Globe } from "lucide-react";
import ApplicationModal from "./components/ApplicationModal";
import ServerList from "./components/ServerList";
import ServerSearch from "./components/ServerSearch";
import { useDiscoverServers } from "./hooks/useDiscoverServers";

export default function DiscoverServersPage() {
  const {
    servers,
    search,
    setSearch,
    loading,
    refreshing,
    pageError,
    setPageError,
    actionError,
    selectedServer,
    form,
    setForm,
    submitting,
    loadData,
    loadServers,
    handleSearch,
    openApplication,
    closeApplication,
    handleSubmitApplication,
    getServerStatus,
  } = useDiscoverServers();

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <section>
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm text-zinc-500">Community directory</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Discover servers
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Explore Minecraft communities, find one that fits you, and send an
              application to join.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-xs text-zinc-400 sm:self-auto">
            <Globe size={15} className="text-emerald-400" />
            Public communities
          </div>
        </div>
      </section>

      <ServerSearch
        search={search}
        onSearchChange={setSearch}
        onSubmit={handleSearch}
        refreshing={refreshing}
      />

      {pageError && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-500/20 bg-red-500/10 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-400" />

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-red-300">
                Unable to load servers
              </p>

              <p className="mt-1 break-words text-sm text-red-300/70">
                {pageError}
              </p>

              <button
                type="button"
                onClick={() => void loadData(search)}
                className="mt-3 text-sm font-medium text-red-300 underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      <ServerList
        servers={servers}
        loading={loading}
        pageError={pageError}
        search={search}
        getServerStatus={getServerStatus}
        onApply={openApplication}
        onClearSearch={() => {
          setSearch("");
          setPageError("");
          void loadServers();
        }}
      />

      <footer className="mt-12 border-t border-zinc-800 pt-6">
        <p className="text-center text-xs text-zinc-600">
          ServersCraft · Find your Minecraft community
        </p>
      </footer>

      {selectedServer && (
        <ApplicationModal
          server={selectedServer}
          form={form}
          setForm={setForm}
          submitting={submitting}
          actionError={actionError}
          onClose={closeApplication}
          onSubmit={handleSubmitApplication}
        />
      )}
    </div>
  );
}
