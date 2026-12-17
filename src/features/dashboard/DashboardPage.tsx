import {
  Compass,
  Crown,
  Plus,
  Server,
  ShieldAlert,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";

import { Button, Skeleton } from "../../components/ui";
import ServerList from "../../components/servers/ServerList";
import { useAuth } from "../../contexts/AuthContext";
import { LEFT_ALIGNED_PAGE_CLASS_NAME } from "../../constants/layout";
import "../landing/landing.css";
import "./dashboard.css";
import DashboardDecor from "./components/DashboardDecor";
import { useServers } from "./hooks/useServers";

export default function DashboardPage() {
  const { user } = useAuth();
  const { servers, loadingServers, serversError, loadServers } = useServers();

  const username =
    user?.user_metadata?.username || user?.email?.split("@")[0] || "Account";

  const stats = [
    {
      label: "Total servers",
      value: servers.length,
      icon: Server,
      color: "text-emerald-400",
      background: "bg-emerald-400/10",
    },
    {
      label: "Owned",
      value: servers.filter((server) => server.access_type === "owner").length,
      icon: Crown,
      color: "text-amber-400",
      background: "bg-amber-400/10",
    },
    {
      label: "Staff",
      value: servers.filter((server) => server.access_type === "staff").length,
      icon: ShieldCheck,
      color: "text-sky-400",
      background: "bg-sky-400/10",
    },
    {
      label: "Joined",
      value: servers.filter((server) => server.access_type === "player").length,
      icon: Users,
      color: "text-violet-400",
      background: "bg-violet-400/10",
    },
    {
      label: "Restricted",
      value: servers.filter((server) => server.access_type === "banned").length,
      icon: ShieldAlert,
      color: "text-red-400",
      background: "bg-red-400/10",
    },
  ];

  return (
    <div
      className={`dash-root dash-page-shell ${LEFT_ALIGNED_PAGE_CLASS_NAME} space-y-8`}
    >
      {/* Welcome */}
      <section id="overview" className="space-y-6">
        <div className="dash-hero-frame">
          <img
            className="dash-hero-art"
            src="/backgrounds/enchanted-voxel-castle.png?v=4"
            alt=""
            width={1672}
            height={941}
            decoding="async"
          />
        <div className="dash-hero-row dash-hero-backdrop flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
          <DashboardDecor />
          <div>
            <p className="text-sm font-medium text-emerald-400">
              Personal workspace
            </p>

            <h1 className="dash-title mt-1 text-2xl tracking-tight text-zinc-100 sm:text-3xl">
              Welcome back, {username}
            </h1>

            <div className="dash-pixel-strip" aria-hidden="true" />

            <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
              Keep track of your Minecraft communities and manage your server
              memberships from one place.
            </p>
          </div>

          <Link to="/discover" className="dash-btn-primary shrink-0">
            <Compass size={17} aria-hidden="true" />
            Discover servers
          </Link>
        </div>
        </div>

        {/* Activity summary */}
        <div className="dash-stat-grid grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5 lg:gap-5">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div key={stat.label} className="dash-stat">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-500">
                    {stat.label}
                  </span>

                  <div
                    className={`dash-stat-icon ${stat.background} ${stat.color}`}
                  >
                    <Icon size={16} aria-hidden="true" />
                  </div>
                </div>

                {loadingServers ? (
                  <Skeleton className="mt-3 h-7 w-10" />
                ) : (
                  <p className="dash-stat-value mt-2 text-zinc-100">
                    {stat.value}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Server workspace */}
      <section id="servers" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-5 sm:gap-8">
          <div>
            <h2 className="dash-section-title text-zinc-100">Your Servers</h2>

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
          variant="dashboard"
          servers={servers}
          loading={loadingServers}
          error={serversError}
          onRetry={() => void loadServers()}
        />
      </section>

      <footer className="dash-footer-line pt-6">
        <p className="text-center text-xs text-zinc-600">
          ServersCraft · Minecraft community management
        </p>
      </footer>
    </div>
  );
}
