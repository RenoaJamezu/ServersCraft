import { Menu } from "lucide-react";

import { CONTENT_CONTAINER_X_CLASS_NAME } from "../../constants/layout";
import { IconButton, ThemeToggle } from "../ui";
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
    <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur">
      <div
        className={`flex h-16 items-center gap-4 ${CONTENT_CONTAINER_X_CLASS_NAME}`}
      >
        <IconButton
          icon={<Menu size={19} />}
          label="Open navigation"
          variant="secondary"
          size="md"
          onClick={onMenuClick}
          className="lg:hidden"
        />

        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold text-zinc-100">
            {title}
          </h1>

          {subtitle && (
            <p className="truncate text-xs text-zinc-500">{subtitle}</p>
          )}
        </div>

        <ThemeToggle />
        <NotificationBell />
      </div>
    </header>
  );
}
