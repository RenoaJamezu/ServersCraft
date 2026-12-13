
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, AlertCircle, Server } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { supabase } from "../../utils/supabase";
import { ThemeToggle } from "../../components/ui";
import {
  formatFee,
  type ServerRecord,
} from "./utils/discoveryHelpers";

async function fetchPublicServer(slug: string): Promise<ServerRecord | null> {
  const { data, error } = await supabase.rpc("discover_servers", {
    p_search: slug,
  });

  if (error) throw error;

  const servers = (data ?? []) as ServerRecord[];

  return servers.find((server) => server.slug === slug) ?? null;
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

  function handleApply() {
    if (!server) return;

    if (!user) {
      navigate("/login", {
        state: { from: location },
      });
      return;
    }

    navigate(`/discover?apply=${encodeURIComponent(server.slug)}`);
  }

  if (isPending) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-4">
        <ThemeToggle className="fixed right-4 top-4 z-40" />
        <div className="w-full max-w-2xl space-y-4">
          <div className="h-8 w-48 animate-pulse rounded-lg bg-zinc-800" />
          <div className="h-40 animate-pulse rounded-2xl bg-zinc-900" />
          <div className="h-5 w-3/4 animate-pulse rounded bg-zinc-800" />
        </div>
      </main>
    );
  }

  if (error || !server) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-zinc-950 px-4 text-white">
        <ThemeToggle className="fixed right-4 top-4 z-40" />
        <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-10 w-10 text-zinc-500" />
          <h1 className="text-xl font-semibold">
            Server not found
          </h1>
          <p className="mt-2 text-sm text-zinc-500">
            This server may be private, unavailable, or no longer exist.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to ServersCraft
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
          to="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          ServersCraft
        </Link>

        <section className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900">
          <div className="border-b border-zinc-800 bg-gradient-to-br from-emerald-400/10 to-transparent p-6 sm:p-10">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/20 bg-emerald-400/10">
              <Server className="h-7 w-7 text-emerald-400" />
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
          </div>

          <div className="space-y-6 p-6 sm:p-10">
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
                <p className="text-xs text-zinc-500">Monthly membership fee</p>
                <p className="mt-2 font-medium text-white">
                  {formatFee(server.monthly_fee, server.currency_code)}
                </p>
              </div>
            </div>

            <div className="border-t border-zinc-800 pt-6">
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
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
