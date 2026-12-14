import { useState, type ComponentType } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Server, ShieldAlert, Users } from "lucide-react";

import { Badge } from "../ui";

type SharedServer = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  owner_username: string;
};

type DashboardServer = SharedServer & {
  status: string;
  access_type: "owner" | "staff" | "player" | "banned";
  currency_code: string;
  timezone: string;
  payment_enabled: boolean;
};

type DiscoverServer = SharedServer & {
  currency_code: string;
  monthly_fee: number;
  image_url: string | null;
  logo_url: string | null;
};

type DiscoverStatus = {
  label: string;
  disabled: boolean;
  icon: ComponentType<{ size?: number; className?: string }>;
  style: string;
  buttonStyle: string;
};

type ServerCardProps =
  | {
      variant: "dashboard";
      server: DashboardServer;
    }
  | {
      variant: "discover";
      server: DiscoverServer;
      status: DiscoverStatus;
      onViewDetails: (serverId: string) => void;
    };

function formatFee(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function getServerStatusVariant(
  status: string,
): "success" | "warning" | "neutral" {
  switch (status) {
    case "active":
      return "success";
    case "suspended":
      return "warning";
    default:
      return "neutral";
  }
}

function getAccessLabel(accessType: DashboardServer["access_type"]): string {
  switch (accessType) {
    case "owner":
      return "Owner";
    case "staff":
      return "Staff";
    case "banned":
      return "Banned";
    default:
      return "Player";
  }
}

function getAccessVariant(
  accessType: DashboardServer["access_type"],
): "success" | "info" | "neutral" | "danger" {
  switch (accessType) {
    case "owner":
      return "success";
    case "staff":
      return "info";
    case "banned":
      return "danger";
    default:
      return "neutral";
  }
}

function DashboardCard({ server }: { server: DashboardServer }) {
  const isBanned = server.access_type === "banned";

  const content = (
    <div className="flex h-full flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
            isBanned
              ? "border-red-500/20 bg-red-500/10 text-red-400"
              : "border-emerald-400/20 bg-emerald-400/10 text-emerald-400"
          }`}
        >
          {isBanned ? (
            <ShieldAlert size={21} aria-hidden="true" />
          ) : (
            <Server size={21} aria-hidden="true" />
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Badge
            variant={getAccessVariant(server.access_type)}
            className="capitalize"
          >
            {getAccessLabel(server.access_type)}
          </Badge>

          <Badge
            variant={getServerStatusVariant(server.status)}
            className="capitalize"
            icon={
              <span
                className="h-1.5 w-1.5 rounded-full bg-current"
                aria-hidden="true"
              />
            }
          >
            {server.status}
          </Badge>
        </div>
      </div>

      <div className="min-w-0 space-y-1">
        <h3 className="truncate text-base font-semibold text-zinc-100">
          {server.name}
        </h3>

        <p className="truncate text-xs text-zinc-500">
          Owner{" "}
          <span className="font-medium text-zinc-300">
            {server.owner_username}
          </span>
        </p>
      </div>

      <p className="line-clamp-2 min-h-10 text-sm leading-5 text-zinc-400">
        {server.description || "No description provided."}
      </p>

      <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-zinc-800 pt-4 text-xs text-zinc-500">
        <span>{server.currency_code}</span>
        <span aria-hidden="true">·</span>
        <span>{server.timezone}</span>
        <span aria-hidden="true">·</span>
        <span>Payments {server.payment_enabled ? "enabled" : "disabled"}</span>
      </div>
    </div>
  );

  if (isBanned) {
    return (
      <div
        aria-label={`${server.name}. You are banned from this server.`}
        className="block h-full cursor-not-allowed rounded-xl border border-red-500/20 bg-zinc-900/40 p-5 opacity-90"
      >
        {content}
      </div>
    );
  }

  return (
    <Link
      to={`/servers/${server.id}`}
      className="block h-full rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition hover:border-emerald-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
    >
      {content}
    </Link>
  );
}

function DiscoverCard({
  server,
  status,
  onViewDetails,
}: {
  server: DiscoverServer;
  status: DiscoverStatus;
  onViewDetails: (serverId: string) => void;
}) {
  const StatusIcon = status.icon;
  const [bannerFailed, setBannerFailed] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  const showBanner = Boolean(server.image_url) && !bannerFailed;
  const showLogo = Boolean(server.logo_url) && !logoFailed;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900 transition duration-300 hover:-translate-y-1 hover:border-emerald-500/30 hover:shadow-xl hover:shadow-black/20">
      {/* Banner and status */}
      <div className="relative h-40 shrink-0 overflow-hidden bg-gradient-to-br from-zinc-800 via-zinc-900 to-emerald-950/50">
        {showBanner && (
          <img
            src={server.image_url!}
            alt={`${server.name} banner`}
            className="absolute inset-0 h-full w-full object-contain object-center bg-zinc-900/40 transition duration-700"
            onError={() => setBannerFailed(true)}
          />
        )}

        {!showBanner && (
          <div className="absolute inset-0 flex items-center justify-center">
            <Server
              size={42}
              className="text-emerald-400/20"
              aria-hidden="true"
            />
          </div>
        )}

        {/* Blends the banner directly into the card body */}
        <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/10 via-zinc-950/10 to-zinc-900" />

        <span
          className={`absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur-xl ${status.style}`}
        >
          <StatusIcon size={13} />
          {status.label}
        </span>
      </div>

      {/* Content overlaps the banner */}
      <div className="relative -mt-10 flex flex-1 flex-col px-5 pb-5">
        {/* Server identity */}
        <div className="flex min-w-0 items-end gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-zinc-900 bg-zinc-800 text-emerald-400 shadow-lg">
            {showLogo ? (
              <img
                src={server.logo_url!}
                alt={`${server.name} logo`}
                className="h-full w-full object-cover"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <Server size={25} aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0 flex-1 pb-1">
            <h3 className="truncate text-base font-bold text-white drop-shadow-md">
              {server.name}
            </h3>

            <p className="mt-1 truncate text-xs text-zinc-400">
              by{" "}
              <span className="font-medium text-zinc-300">
                {server.owner_username}
              </span>
            </p>
          </div>
        </div>

        {/* Description */}
        <p className="mt-5 line-clamp-3 min-h-[4.5rem] whitespace-pre-line text-sm leading-6 text-zinc-400">
          {server.description || "No description provided."}
        </p>

        {/* Pricing and visibility */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              Monthly membership
            </p>

            <p className="mt-1 text-lg font-bold text-zinc-100">
              {Number(server.monthly_fee) === 0
                ? "Free"
                : formatFee(Number(server.monthly_fee), server.currency_code)}
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-zinc-800/80 px-3 py-1.5 text-xs font-medium text-zinc-400">
            <Users size={14} />
            Public
          </div>
        </div>

        {/* Action */}
        <button
          type="button"
          onClick={() => onViewDetails(server.id)}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-700/80 bg-zinc-800/70 px-4 py-3 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
        >
          View server
          <ArrowRight
            size={16}
            className="transition-transform group-hover:translate-x-1"
          />
        </button>
      </div>
    </article>
  );
}

export default function ServerCard(props: ServerCardProps) {
  if (props.variant === "dashboard") {
    return <DashboardCard server={props.server} />;
  }

  return (
    <DiscoverCard
      server={props.server}
      status={props.status}
      onViewDetails={props.onViewDetails}
    />
  );
}
