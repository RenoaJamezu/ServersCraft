import { ArrowRight, Server, Users } from "lucide-react";
import type { ServerRecord } from "../utils/discoveryHelpers";

type ServerStatus = {
  label: string;
  disabled: boolean;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  style: string;
  buttonStyle: string;
};

type ServerCardProps = {
  server: ServerRecord;
  status: ServerStatus;
  onViewDetails: (server: ServerRecord) => void;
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

export default function ServerCard({
  server,
  status,
  onViewDetails,
}: ServerCardProps) {
  const StatusIcon = status.icon;

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition hover:border-emerald-500/30 hover:bg-zinc-900/70">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10 text-emerald-400 transition group-hover:bg-emerald-400/15">
          <Server size={21} />
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${status.style}`}
        >
          <StatusIcon size={13} />
          {status.label}
        </span>
      </div>

      <div className="mt-5">
        <h3 className="truncate text-base font-semibold text-zinc-100">
          {server.name}
        </h3>

        <p className="mt-1 truncate text-xs text-zinc-500">
          Owner{" "}
          <span className="font-medium text-zinc-300">
            {server.owner_username}
          </span>
        </p>
      </div>

      <p className="mt-4 line-clamp-3 min-h-[4.5rem] whitespace-pre-line text-sm leading-6 text-zinc-400">
        {server.description || "No description provided."}
      </p>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-zinc-800 pt-4">
        <div>
          <p className="text-xs text-zinc-500">Monthly membership</p>

          <p className="mt-1 text-base font-semibold text-zinc-100">
            {Number(server.monthly_fee) === 0
              ? "Free"
              : formatFee(Number(server.monthly_fee), server.currency_code)}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <Users size={15} />
          Public
        </div>
      </div>

      <button
        type="button"
        onClick={() => onViewDetails(server)}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800/70 px-4 py-2.5 text-sm font-semibold text-zinc-200 transition hover:border-emerald-500/40 hover:bg-emerald-500/10 hover:text-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50"
      >
        View details
        <ArrowRight size={16} />
      </button>
    </article>
  );
}
