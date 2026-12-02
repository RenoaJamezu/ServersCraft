import { Menu } from "lucide-react";
import NotificationBell from "../../features/notifications/components/NotificationBell";

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
};

export default function AppHeader({
  title,
  subtitle,
  onMenuClick,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-zinc-800 bg-zinc-950/95 px-5 backdrop-blur sm:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        aria-label="Open navigation"
        className="rounded-lg border border-zinc-800 p-2 text-zinc-400 transition hover:bg-zinc-900 hover:text-white lg:hidden"
      >
        <Menu size={19} />
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="truncate text-sm font-semibold text-zinc-100">
          {title}
        </h1>

        {subtitle && (
          <p className="truncate text-xs text-zinc-500">{subtitle}</p>
        )}
      </div>

      <NotificationBell />
    </header>
  );
}
