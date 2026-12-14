import { ChevronLeft, ChevronRight } from "lucide-react";

type AuditLogPaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number | ((current: number) => number)) => void;
};

export default function AuditLogPagination({
  page,
  totalPages,
  onPageChange,
}: AuditLogPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Audit log pagination"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-zinc-500">
        Page {page} of {totalPages}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange((current) => Math.max(1, current - 1))}
          disabled={page <= 1}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-800 px-3 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          Previous
        </button>

        <button
          type="button"
          onClick={() =>
            onPageChange((current) => Math.min(totalPages, current + 1))
          }
          disabled={page >= totalPages}
          className="inline-flex h-9 items-center gap-1 rounded-lg border border-zinc-800 px-3 text-sm text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
