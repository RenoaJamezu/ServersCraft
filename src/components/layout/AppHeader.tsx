import { Menu } from "lucide-react";

import { PERSONAL_WORKSPACE_PAGE_X_PADDING_CLASS_NAME } from "../../constants/layout";
import { IconButton, ThemeToggle } from "../ui";
import NotificationBell from "../../features/notifications/components/NotificationBell";

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
  alignWithPersonalWorkspace?: boolean;
  variant?: "default" | "server-workspace";
};

const DEFAULT_HEADER_X_PADDING_CLASS_NAME = "px-5 sm:px-8";

export default function AppHeader({
  title,
  subtitle,
  onMenuClick,
  alignWithPersonalWorkspace = false,
  variant = "default",
}: AppHeaderProps) {
  const paddingClassName = alignWithPersonalWorkspace
    ? PERSONAL_WORKSPACE_PAGE_X_PADDING_CLASS_NAME
    : DEFAULT_HEADER_X_PADDING_CLASS_NAME;

  const isServerWorkspace = variant === "server-workspace";

  return (
    <header
      className={`sticky top-0 z-30 w-full max-w-full min-w-0 border-b border-zinc-800 bg-zinc-950/95 backdrop-blur ${
        isServerWorkspace ? "server-workspace-header" : ""
      }`}
    >
      <div
        className={`flex h-16 min-w-0 items-center gap-4 ${paddingClassName}`}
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
          <h1
            className={`truncate text-sm font-semibold text-zinc-100 ${
              isServerWorkspace ? "server-workspace-header__title" : ""
            }`}
          >
            {title}
          </h1>

          {subtitle && (
            <p
              className={`truncate text-xs text-zinc-500 ${
                isServerWorkspace ? "server-workspace-header__subtitle" : ""
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>

        <ThemeToggle />
        <NotificationBell />
      </div>
    </header>
  );
}