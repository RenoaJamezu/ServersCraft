import type { ServerWorkspaceRecord } from "../hooks/useServerWorkspace";

type ServerOverviewProps = {
  server: ServerWorkspaceRecord;
};

function formatCreatedDate(date: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeZone: timezone,
    }).format(new Date(date));
  } catch {
    return new Date(date).toLocaleDateString();
  }
}

export default function ServerOverview({ server }: ServerOverviewProps) {
  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Server overview</h2>
      <p className="mt-1 text-sm text-zinc-500">
        Your server configuration at a glance.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Server name
          </p>
          <p className="mt-3 truncate text-base font-semibold text-zinc-100">
            {server.name}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Currency
          </p>
          <p className="mt-3 text-base font-semibold text-zinc-100">
            {server.currency_code}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Timezone
          </p>
          <p className="mt-3 truncate text-base font-semibold text-zinc-100">
            {server.timezone}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Payments
          </p>
          <p className="mt-3 text-base font-semibold text-zinc-100">
            {server.payment_enabled ? "Enabled" : "Disabled"}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Server URL slug
          </p>
          <p className="mt-3 truncate text-base font-semibold text-zinc-100">
            /{server.slug}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Created
          </p>
          <p className="mt-3 text-base font-semibold text-zinc-100">
            {formatCreatedDate(server.created_at, server.timezone)}
          </p>
        </div>
      </div>
    </section>
  );
}
