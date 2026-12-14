import { LoaderCircle, Search } from "lucide-react";
import type { FormEvent } from "react";

type ServerSearchProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  refreshing: boolean;
};

export default function ServerSearch({
  search,
  onSearchChange,
  onSubmit,
  refreshing,
}: ServerSearchProps) {
  return (
    <form
      onSubmit={onSubmit}
      role="search"
      className="flex w-full items-center gap-2"
    >
      <div className="relative min-w-0 flex-1">
        <Search
          size={14}
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500"
        />
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search servers..."
          aria-label="Search public servers by name or URL"
          title="Search by server name or URL"
          className="h-8 w-full rounded-lg border border-zinc-700 bg-zinc-950 pl-8 pr-2.5 text-sm! leading-5! font-medium! text-white outline-none transition placeholder:text-zinc-500 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
        />
      </div>

      <button
        type="submit"
        disabled={refreshing}
        className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-3 text-sm! leading-5! font-medium! text-zinc-950 transition hover:bg-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {refreshing && (
          <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
        )}
        Search
      </button>
    </form>
  );
}
