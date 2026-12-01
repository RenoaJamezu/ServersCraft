import { Send, Server, Users } from "lucide-react";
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
  onApply: (server: ServerRecord) => void;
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
  onApply,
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
        <p className="mt-1 truncate text-xs text-zinc-500">/{server.slug}</p>
      </div>

      <p className="mt-4 line-clamp-3 min-h-[4.5rem] text-sm leading-6 text-zinc-400">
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
        disabled={status.disabled}
        onClick={() => onApply(server)}
        className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-80 ${status.buttonStyle}`}
      >
        {status.disabled ? <StatusIcon size={16} /> : <Send size={15} />}
        {status.label}
      </button>
    </article>
  );
}
