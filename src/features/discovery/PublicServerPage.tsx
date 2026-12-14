import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Globe,
  Link2,
  MessageCircle,
  Server,
} from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../../contexts/AuthContext";
import { ThemeToggle } from "../../components/ui";
import { supabase } from "../../utils/supabase";
import { formatFee, type ServerRecord } from "./utils/discoveryHelpers";

type PublicContactLink = {
  id: string;
  label: string;
  url: string;
  platform:
    | "discord"
    | "facebook"
    | "instagram"
    | "youtube"
    | "tiktok"
    | "website"
    | "other"
    | "custom";
  display_order: number;
};

const PLATFORM_LABELS: Record<PublicContactLink["platform"], string> = {
  discord: "Discord",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  tiktok: "TikTok",
  website: "Website",
  other: "Other",
  custom: "Community link",
};

async function fetchPublicServer(slug: string): Promise<ServerRecord | null> {
  const { data, error } = await supabase.rpc("discover_servers", {
    p_search: slug,
  });

  if (error) throw error;

  const servers = (data ?? []) as ServerRecord[];

  return servers.find((server) => server.slug === slug) ?? null;
}

async function fetchPublicContactLinks(
  serverId: string,
): Promise<PublicContactLink[]> {
  const { data, error } = await supabase
    .from("server_contact_links")
    .select("id, label, url, platform, display_order")
    .eq("server_id", serverId)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;

  return (data ?? []) as PublicContactLink[];
}

function getPlatformIcon(platform: PublicContactLink["platform"]) {
  switch (platform) {
    case "discord":
      return MessageCircle;
    case "website":
      return Globe;
    default:
      return Link2;
  }
}

function PublicServerSkeleton() {
  return (
    <main className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-4">
      <ThemeToggle className="fixed right-4 top-4 z-40" />

      <div className="w-full max-w-3xl space-y-4">
        <div className="h-5 w-32 animate-pulse rounded bg-zinc-800" />
        <div className="h-48 animate-pulse rounded-2xl bg-zinc-900" />
        <div className="h-8 w-2/3 animate-pulse rounded bg-zinc-800" />
        <div className="h-24 animate-pulse rounded-xl bg-zinc-900" />
      </div>
    </main>
  );
}

export default function PublicServerPage() {
  const { slug = "" } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const {
    data: server,
    isPending,
    error,
  } = useQuery({
    queryKey: ["public-server", slug],
    queryFn: () => fetchPublicServer(slug),
    enabled: Boolean(slug),
  });

  const {
    data: contactLinks = [],
    isPending: contactLinksPending,
    error: contactLinksError,
  } = useQuery({
    queryKey: ["public-server-contact-links", server?.server_id],
    queryFn: () => fetchPublicContactLinks(server!.server_id),
    enabled: Boolean(server?.server_id),
  });

  function handleApply() {
    if (!server || server.is_owner) return;

    if (!user) {
      navigate("/login", {
        state: { from: location },
      });
      return;
    }

    navigate(`/discover?apply=${encodeURIComponent(server.slug)}`);
  }

  if (isPending) {
    return <PublicServerSkeleton />;
  }

  if (error || !server) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
        <ThemeToggle className="fixed right-4 top-4 z-40" />

        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-zinc-500" />

          <h1 className="text-xl font-semibold">Server not found</h1>

          <p className="mt-2 text-sm text-zinc-500">
            This server may be private, unavailable, or no longer exist.
          </p>

          <Link
            to="/discover"
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Discover
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen bg-zinc-950 px-4 py-10 text-white sm:px-6 sm:py-16">
      <ThemeToggle className="fixed right-4 top-4 z-40" />

      <div className="mx-auto w-full max-w-3xl">
        <Link
          to="/discover"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Discover
        </Link>

        <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          <div className="relative h-40 overflow-hidden bg-gradient-to-br from-emerald-400/20 via-zinc-900 to-zinc-950 sm:h-56">
            {server.image_url && (
              <img
                src={server.image_url}
                alt={`${server.name} banner`}
                className="h-full w-full object-cover"
              />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/80 via-transparent to-transparent" />
          </div>

          <div className="relative px-6 pb-6 sm:px-10 sm:pb-10">
            <div className="-mt-12 mb-5 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border-4 border-zinc-900 bg-zinc-800 shadow-xl">
              {server.logo_url ? (
                <img
                  src={server.logo_url}
                  alt={`${server.name} logo`}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Server className="h-9 w-9 text-emerald-400" />
              )}
            </div>

            <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Public Minecraft Server
            </p>

            <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">
              {server.name}
            </h1>

            <p className="mt-3 text-sm text-zinc-500">
              serverscraft.com/s/{server.slug}
            </p>

            <div className="mt-8 space-y-8">
              <div>
                <h2 className="text-sm font-semibold text-zinc-300">
                  About this server
                </h2>

                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-zinc-400">
                  {server.description || "No server description provided."}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                  <p className="text-xs text-zinc-500">Server owner</p>
                  <p className="mt-2 font-medium text-white">
                    {server.owner_username}
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                  <p className="text-xs text-zinc-500">
                    Monthly membership fee
                  </p>
                  <p className="mt-2 font-medium text-white">
                    {formatFee(server.monthly_fee, server.currency_code)}
                  </p>
                </div>
              </div>

              <div className="border-t border-zinc-800 pt-6">
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-zinc-300">
                    Community and social links
                  </h2>
                  <p className="mt-1 text-xs text-zinc-500">
                    Connect with this server's community.
                  </p>
                </div>

                {contactLinksPending ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {Array.from({ length: 2 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-16 animate-pulse rounded-xl border border-zinc-800 bg-zinc-950"
                      />
                    ))}
                  </div>
                ) : contactLinksError ? (
                  <p className="rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
                    Community links could not be loaded. Please try again later.
                  </p>
                ) : contactLinks.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {contactLinks.map((link) => {
                      const PlatformIcon = getPlatformIcon(link.platform);

                      return (
                        <a
                          key={link.id}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex min-w-0 items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 transition hover:border-emerald-400/40 hover:bg-zinc-800/70"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-400/10 text-emerald-400 transition group-hover:bg-emerald-400/15">
                            <PlatformIcon className="h-5 w-5" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-zinc-200 transition group-hover:text-emerald-400">
                              {link.label}
                            </p>
                            <p className="mt-1 text-xs text-zinc-500">
                              {PLATFORM_LABELS[link.platform]}
                            </p>
                          </div>

                          <ExternalLink className="h-4 w-4 shrink-0 text-zinc-600 transition group-hover:text-emerald-400" />
                        </a>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950 p-5 text-center">
                    <MessageCircle className="mx-auto h-6 w-6 text-zinc-600" />
                    <p className="mt-2 text-sm text-zinc-500">
                      No community links have been added yet.
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-zinc-800 pt-6">
                {server.is_owner ? (
                  <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 px-5 py-3 text-center">
                    <p className="text-sm font-semibold text-emerald-400">
                      You own this server
                    </p>
                    <p className="mt-1 text-xs text-zinc-500">
                      You cannot apply to join your own server.
                    </p>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleApply}
                      className="flex h-11 w-full items-center justify-center rounded-lg bg-emerald-400 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300"
                    >
                      Apply to Join
                    </button>

                    <p className="mt-3 text-center text-xs text-zinc-600">
                      {user
                        ? "Continue to submit your application."
                        : "Sign in or create an account to apply."}
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-zinc-700">
          Powered by ServersCraft
        </p>
      </div>
    </main>
  );
}
