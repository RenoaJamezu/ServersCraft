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
          className="dash-search-input"
        />
      </div>

      <button
        type="submit"
        disabled={refreshing}
        className="dash-search-submit"
      >
        {refreshing && (
          <LoaderCircle size={14} className="animate-spin" aria-hidden="true" />
        )}
        Search
      </button>
    </form>
  );
}