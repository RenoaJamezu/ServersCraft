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
    <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/30 p-4 sm:p-5">
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500"
          />
          <input
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by server name or URL..."
            aria-label="Search public servers"
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15"
          />
        </div>

        <button
          type="submit"
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-400 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {refreshing ? (
            <LoaderCircle size={17} className="animate-spin" />
          ) : (
            <Search size={17} />
          )}
          Search servers
        </button>
      </form>

      <p className="mt-3 text-xs text-zinc-600">
        Search for a community by its name or server URL.
      </p>
    </section>
  );
}
