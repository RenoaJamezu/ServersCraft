import { Search } from "lucide-react";

import { AUDIT_ACTION_OPTIONS } from "../utils/auditLogHelpers";

type AuditLogFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
  action: string;
  onActionChange: (value: string) => void;
};

export default function AuditLogFilters({
  search,
  onSearchChange,
  action,
  onActionChange,
}: AuditLogFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">Search audit logs</span>

        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          aria-hidden="true"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search actor, target, action, or record..."
          className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/60 pl-9 pr-3 text-sm text-zinc-200 outline-none transition placeholder:text-zinc-600 focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10"
        />
      </label>

      <label className="w-full sm:w-56">
        <span className="sr-only">Filter by action</span>

        <select
          value={action}
          onChange={(event) => onActionChange(event.target.value)}
          className="h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 text-sm text-zinc-300 outline-none transition focus:border-emerald-500/50 focus:ring-2 focus:ring-emerald-500/10"
        >
          {AUDIT_ACTION_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
