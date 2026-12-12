
import { useEffect, useRef } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Globe,
  Send,
  Server,
} from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import ApplicationModal from "./components/ApplicationModal";
import ServerList from "./components/ServerList";
import ServerSearch from "./components/ServerSearch";
import { useDiscoverServers } from "./hooks/useDiscoverServers";
import { formatFee, type ServerRecord } from "./utils/discoveryHelpers";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";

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
    viewingServer,
    openServerDetails,
    closeServerDetails,
    selectedServer,
    form,
    setForm,
    submitting,
    applicationQuestions,
    applicationQuestionsLoading,
    applicationQuestionsError,
    loadData,
    loadServers,
    isActiveMember,
    handleSearch,
    openApplication,
    closeApplication,
    handleSubmitApplication,
    getServerStatus,
  } = useDiscoverServers();

  const discoverableServers = servers.filter((server) => {
    const status = getServerStatus(server.server_id);
    return (
      status.label !== "Already a member" &&
      status.label !== "Access restricted"
    );
  });

  useEffect(() => {
    const applySlug = searchParams.get("apply");

    if (!applySlug || loading || pageError) return;
    if (lastAutoApplySlug.current === applySlug) return;

    const server = servers.find((item) => item.slug === applySlug);

    if (!server) return;

    lastAutoApplySlug.current = applySlug;

    const status = getServerStatus(server.server_id);

    if (status.disabled) {
      openServerDetails(server);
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
    openServerDetails,
    openApplication,
  ]);

  function handleViewServer(server: ServerRecord) {
    if (isActiveMember(server.server_id)) {
      navigate(`/servers/${server.server_id}`);
      return;
    }

    openServerDetails(server);
  }

  function renderServerDetails(server: ServerRecord) {
    const status = getServerStatus(server.server_id);
    const StatusIcon = status.icon;
    const isBanned = status.buttonLabel === "You are banned from this server";

    return (
      <section className="mt-9">
        <button
          type="button"
          onClick={closeServerDetails}
          className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-emerald-400"
        >
          <ArrowLeft size={16} />
          Back to servers
        </button>

        <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/40">
          <div className="border-b border-zinc-800 p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400">
                  <Server size={27} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    {server.name}
                  </h2>
                  <p className="mt-1 break-all text-sm text-zinc-500">
                    /{server.slug}
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium ${status.style}`}
              >
                <StatusIcon size={14} />
                {status.label}
              </span>
            </div>

            <div className="mt-8">
              <h3 className="text-sm font-semibold text-zinc-200">
                About this server
              </h3>

              <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-zinc-400">
                {server.description ||
                  "This server hasn't added a description yet."}
              </p>
            </div>
          </div>

          <div className="grid gap-5 border-b border-zinc-800 p-6 sm:grid-cols-2 sm:p-8">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-emerald-400">
                <CreditCard size={19} />
              </div>

              <div>
                <p className="text-xs text-zinc-500">Monthly membership</p>
                <p className="mt-1 text-sm font-semibold text-zinc-100">
                  {Number(server.monthly_fee) === 0
                    ? "Free"
                    : formatFee(
                      Number(server.monthly_fee),
                      server.currency_code,
                    )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-emerald-400">
                <Globe size={19} />
              </div>

              <div>
                <p className="text-xs text-zinc-500">Visibility</p>
                <p className="mt-1 text-sm font-semibold text-zinc-100">
                  Public community
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Interested in joining?
              </h3>
              <p className="mt-1 text-sm leading-6 text-zinc-500">
                {isBanned
                  ? "You cannot access this server."
                  : status.disabled
                    ? "Your current application or membership status is shown above."
                    : "Send an application to the server owner to request access."}
              </p>
            </div>

            <button
              type="button"
              disabled={status.disabled}
              onClick={() => openApplication(server)}
              className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-70 ${status.buttonStyle}`}
            >
              {status.disabled ? <StatusIcon size={16} /> : <Send size={15} />}
              {status.buttonLabel}
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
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

      {!viewingServer && (
        <>
          <ServerSearch
            search={search}
            onSearchChange={setSearch}
            onSubmit={handleSearch}
            refreshing={refreshing}
          />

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
        </>
      )}

      {viewingServer && renderServerDetails(viewingServer)}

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
