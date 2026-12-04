import { Plus } from "lucide-react";

import { Button } from "../../components/ui";
import { useAuth } from "../../contexts/AuthContext";
import { NARROW_PAGE_CLASS_NAME } from "../../constants/layout";
import { useServers } from "./hooks/useServers";
import ServerList from "./components/ServerList";

export default function DashboardPage() {
  const { user } = useAuth();
  const { servers, loadingServers, serversError, loadServers } = useServers();

  const username =
    user?.user_metadata?.username || user?.email?.split("@")[0] || "Account";

  return (
    <div className={NARROW_PAGE_CLASS_NAME}>
      <section id="overview" className="space-y-2">
        <div>
          <p className="text-sm text-zinc-500">Personal workspace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Welcome back, {username}
          </h1>
        </div>

        <p className="max-w-2xl text-sm leading-6 text-zinc-400">
          Manage your Minecraft servers and communities from one workspace.
        </p>
      </section>

      <section id="servers" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-100">
              Your servers
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
              Servers you own, manage, or have joined.
            </p>
          </div>

          <div className="flex flex-col items-start gap-1.5">
            <Button
              type="button"
              disabled
              title="Purchase a plan to unlock server creation"
              variant="secondary"
              leftIcon={<Plus size={17} />}
            >
              Create server
            </Button>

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
        />
      </section>

      <footer className="border-t border-zinc-800 pt-6">
        <p className="text-center text-xs text-zinc-600">
          ServersCraft · Minecraft community management
        </p>
      </footer>
    </div>
  );
}
