import { formatAuditJson, hasAuditDetails } from "../utils/auditLogHelpers";
import type { AuditLogRecord } from "../hooks/useAuditLogs";

function JsonPanel({
  title,
  value,
  emptyLabel,
}: {
  title: string;
  value: string | null;
  emptyLabel: string;
}) {
  return (
    <div className="min-w-0">
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </h4>

      {value ? (
        <pre className="max-h-80 overflow-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs leading-6 text-zinc-300">
          {value}
        </pre>
      ) : (
        <p className="rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-500">
          {emptyLabel}
        </p>
      )}
    </div>
  );
}

export default function AuditLogDetails({ log }: { log: AuditLogRecord }) {
  if (!hasAuditDetails(log)) {
    return (
      <p className="text-sm text-zinc-500">
        No additional change details were recorded for this event.
      </p>
    );
  }

  const oldData = formatAuditJson(log.old_data);
  const newData = formatAuditJson(log.new_data);
  const metadata = formatAuditJson(log.metadata);

  return (
    <div className="space-y-4">
      {(oldData || newData) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <JsonPanel
            title="Before"
            value={oldData}
            emptyLabel="No previous data"
          />

          <JsonPanel title="After" value={newData} emptyLabel="No new data" />
        </div>
      )}

      {metadata && (
        <JsonPanel
          title="Additional metadata"
          value={metadata}
          emptyLabel="No metadata"
        />
      )}
    </div>
  );
}
