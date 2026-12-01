import { useState } from "react";
import { Plus } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { useServers } from "./hooks/useServers";
import ServerList from "./components/ServerList";
import CreateServerModal from "./components/CreateServerModal";

export default function DashboardPage() {
  const { user } = useAuth();
  const { servers, loadingServers, serversError, loadServers, createServer } =
    useServers();

  const [showCreateModal, setShowCreateModal] = useState(false);

  const username =
    user?.user_metadata?.username || user?.email?.split("@")[0] || "Account";

  function handleCreateSuccess() {
    setShowCreateModal(false);
    void loadServers();
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
      <section id="overview">
        <p className="text-sm text-zinc-500">Personal workspace</p>

        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome back, {username}
        </h1>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
          Manage your Minecraft servers and communities from one workspace.
        </p>
      </section>

      <section id="servers" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">
              Your servers
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Servers you own or have joined.
            </p>
          </div>

          <div className="flex flex-col items-start gap-1.5">
            <button
              type="button"
              disabled
              title="Purchase a plan to unlock server creation"
              className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-zinc-500 opacity-70"
            >
              <Plus size={17} />
              Create server
            </button>

            <p className="text-xs text-zinc-500">
              Requires a ServersCraft plan
            </p>
          </div>
        </div>

        <ServerList
          servers={servers}
          loading={loadingServers}
          error={serversError}
          onRetry={() => void loadServers()}
          onCreateServer={() => setShowCreateModal(true)}
        />
      </section>

      <footer className="mt-12 border-t border-zinc-800 pt-6">
        <p className="text-center text-xs text-zinc-600">
          ServersCraft · Minecraft community management
        </p>
      </footer>

      {showCreateModal && (
        <CreateServerModal
          onClose={() => setShowCreateModal(false)}
          onCreate={createServer}
          onCreated={handleCreateSuccess}
        />
      )}
    </div>
  );
}
