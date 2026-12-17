import { useEffect, useRef } from "react";
import { AlertCircle, Globe } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

import ApplicationModal from "./components/ApplicationModal";
import ServerSearch from "./components/ServerSearch";
import ServerList from "../../components/servers/ServerList";
import { useDiscoverServers } from "./hooks/useDiscoverServers";
import { type ServerRecord } from "./utils/discoveryHelpers";
import { LEFT_ALIGNED_PAGE_CLASS_NAME } from "../../constants/layout";
import "../landing/landing.css";
import "./discover.css";

export default function DiscoverServersPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const lastAutoApplySlug = useRef("");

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
    applicationQuestions,
    applicationQuestionsLoading,
    applicationQuestionsError,
    loadData,
    loadServers,
    handleSearch,
    openApplication,
    closeApplication,
    handleSubmitApplication,
    getServerStatus,
    isActiveMember,
  } = useDiscoverServers();

  const discoverableServers = servers.filter((server) => {
    return getServerStatus(server.server_id).label !== "Access restricted";
  });

  useEffect(() => {
    const applySlug = searchParams.get("apply");

    if (!applySlug || loading || pageError) return;
    if (lastAutoApplySlug.current === applySlug) return;

    const server = servers.find((item) => item.slug === applySlug);

    if (!server) return;

    lastAutoApplySlug.current = applySlug;

    const status = getServerStatus(server.server_id);

    if (server.is_owner || status.disabled) {
      navigate(`/s/${encodeURIComponent(server.slug)}`, {
        replace: true,
      });
    } else {
      openApplication(server);
    }

    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.delete("apply");

    setSearchParams(nextSearchParams, { replace: true });
  }, [
    searchParams,
    setSearchParams,
    servers,
    loading,
    pageError,
    getServerStatus,
    openApplication,
    navigate,
  ]);

  function handleViewServer(server: ServerRecord) {
    if (server.is_owner || isActiveMember(server.server_id)) {
      navigate(`/servers/${encodeURIComponent(server.server_id)}`);
      return;
    }

    navigate(`/s/${encodeURIComponent(server.slug)}`);
  }

  return (
    <div
      className={`dash-root discover-page-shell ${LEFT_ALIGNED_PAGE_CLASS_NAME}`}
    >
      <section>
        <div className="dash-hero-frame">
          <img
            className="dash-hero-art"
            src="/backgrounds/enchanted-voxel-castle.png?v=4"
            alt=""
            width={1672}
            height={941}
            decoding="async"
          />
        <div className="discover-hero-overlay flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between xl:gap-8">
          <div className="min-w-0">
            <p className="text-sm font-medium text-emerald-400">
              Community directory
            </p>

            <h1 className="dash-title mt-1 text-2xl tracking-tight text-white sm:text-3xl">
              Discover Servers
            </h1>

            <div className="dash-pixel-strip" aria-hidden="true" />

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Explore Minecraft communities, find one that fits you, and
              discover what each server offers before applying to join.
            </p>
          </div>

          <div className="flex w-full flex-col gap-3 xl:w-72 xl:shrink-0 xl:items-end">
            <ServerSearch
              search={search}
              onSearchChange={setSearch}
              onSubmit={handleSearch}
              refreshing={refreshing}
            />

            <div className="dash-chip self-start xl:self-end">
              <Globe size={15} className="text-emerald-400" />
              Public communities
            </div>
          </div>
        </div>
        </div>
      </section>

      {pageError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-4"
        >
          <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-400" />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-red-300">
              Unable to load servers
            </p>

            <p className="mt-1 text-sm leading-6 text-red-400/80">
              {pageError}
            </p>

            <button
              type="button"
              onClick={() => void loadData(search)}
              className="mt-3 text-sm font-semibold text-red-300 transition hover:text-white"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      <ServerList
        variant="discover"
        servers={discoverableServers}
        loading={loading}
        pageError={pageError}
        search={search}
        getServerStatus={getServerStatus}
        onViewDetails={handleViewServer}
        onClearSearch={() => {
          setSearch("");
          setPageError("");
          void loadServers();
        }}
      />

      <footer className="dash-footer-line mt-12 pt-6">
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
          questions={applicationQuestions}
          questionsLoading={applicationQuestionsLoading}
          questionsError={applicationQuestionsError}
          onClose={closeApplication}
          onSubmit={handleSubmitApplication}
        />
      )}
    </div>
  );
}
