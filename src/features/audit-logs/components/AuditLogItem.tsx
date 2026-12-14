import { ChevronDown } from "lucide-react";

import type { AuditLogRecord } from "../hooks/useAuditLogs";
import {
  formatAuditAction,
  formatAuditDate,
  hasAuditDetails,
} from "../utils/auditLogHelpers";
import AuditLogDetails from "./AuditLogDetails";

export default function AuditLogItem({
  log,
  expanded,
  onToggle,
}: {
  log: AuditLogRecord;
  expanded: boolean;
  onToggle: () => void;
}) {
  const hasDetails = hasAuditDetails(log);

  return (
    <article className="border-b border-zinc-800 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={`audit-log-details-${log.id}`}
        className="flex w-full flex-col gap-3 p-5 text-left transition hover:bg-zinc-800/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
            {formatAuditAction(log.action)}
          </span>

          <time dateTime={log.created_at} className="text-xs text-zinc-500">
            {formatAuditDate(log.created_at)}
          </time>
        </div>

        <p className="text-sm font-medium leading-6 text-zinc-200">
          {log.summary || formatAuditAction(log.action)}
        </p>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
          <span>
            Actor:{" "}
            <span className="text-zinc-300">
              {log.actor_username || "Unknown user"}
            </span>
          </span>

          {log.target_username && (
            <span>
              Target:{" "}
              <span className="text-zinc-300">{log.target_username}</span>
            </span>
          )}

          {log.entity_type && (
            <span>
              Record:{" "}
              <span className="text-zinc-300">
                {log.entity_type}
                {log.entity_id ? ` · ${log.entity_id}` : ""}
              </span>
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-zinc-600">Event #{log.id}</span>

          <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400">
            {hasDetails
              ? expanded
                ? "Hide details"
                : "View details"
              : "No details"}
            <ChevronDown
              size={14}
              className={`transition-transform ${expanded ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </span>
        </div>
      </button>

      {expanded && (
        <div
          id={`audit-log-details-${log.id}`}
          className="border-t border-zinc-800 bg-zinc-950/40 p-5"
        >
          <AuditLogDetails log={log} />
        </div>
      )}
    </article>
  );
}
