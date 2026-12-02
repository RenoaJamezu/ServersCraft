import { useEffect, useRef, useState } from "react";
import { Bell, Check, CheckCheck, LoaderCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  useNotifications,
  type UserNotification,
} from "../hooks/useNotifications";

function formatNotificationDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

type NotificationItemProps = {
  notification: UserNotification;
  responding: boolean;
  onClick: () => void;
  onRespond: (accept: boolean) => void;
};

function NotificationItem({
  notification,
  responding,
  onClick,
  onRespond,
}: NotificationItemProps) {
  const isUnread = notification.read_at === null;
  const notificationType = notification.notification_type;

  const isStaffInvitation = notificationType === "staff_invitation";

  return (
    <div
      className={`border-b border-zinc-800/80 px-4 py-3 last:border-b-0 ${
        isUnread ? "bg-emerald-400/[0.04]" : ""
      }`}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex w-full gap-3 text-left transition hover:opacity-80"
      >
        <span
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
            isUnread ? "bg-emerald-400" : "bg-transparent"
          }`}
          aria-hidden="true"
        />

        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium text-zinc-100">
            {notification.title}
          </span>

          <span className="mt-1 block text-xs leading-5 text-zinc-400">
            {notification.message}
          </span>

          <span className="mt-2 block text-[11px] text-zinc-600">
            {formatNotificationDate(notification.created_at)}
          </span>
        </span>
      </button>

      {isStaffInvitation && (
        <div className="ml-5 mt-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onRespond(true)}
              disabled={responding}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {responding ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <Check size={14} />
              )}
              Accept
            </button>

            <button
              type="button"
              onClick={() => onRespond(false)}
              disabled={responding}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {responding ? (
                <LoaderCircle size={14} className="animate-spin" />
              ) : (
                <X size={14} />
              )}
              Reject
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);

  const {
    notifications,
    unreadCount,
    loading,
    error,
    actionError,
    respondingInvitationId,
    markAsRead,
    markAllAsRead,
    respondToStaffInvitation,
  } = useNotifications();

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  async function handleNotificationClick(notification: UserNotification) {
    // Pending invitations have their own Accept/Reject actions.
    if (notification.notification_type === "staff_invitation") {
      return;
    }

    if (notification.read_at === null) {
      const success = await markAsRead(notification.id);

      if (!success) return;
    }

    setOpen(false);

    if (notification.action_url) {
      navigate(notification.action_url);
    }
  }

  async function handleInvitationResponse(
    notification: UserNotification,
    accept: boolean,
  ) {
    await respondToStaffInvitation(notification, accept);
  }

  async function handleMarkAllAsRead() {
    await markAllAsRead();
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-800 text-zinc-400 transition hover:bg-zinc-900 hover:text-white"
      >
        <Bell size={19} />

        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-zinc-950 bg-red-500 px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute right-0 top-12 z-50 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl shadow-black/40"
        >
          <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Notifications
              </h2>

              <p className="mt-0.5 text-xs text-zinc-500">
                {unreadCount > 0
                  ? `${unreadCount} unread`
                  : "You're all caught up"}
              </p>
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkAllAsRead()}
                  title="Mark all as read"
                  aria-label="Mark all as read"
                  className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-emerald-400"
                >
                  <CheckCheck size={17} />
                </button>
              )}

              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="rounded-lg p-2 text-zinc-500 transition hover:bg-zinc-800 hover:text-white"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {actionError && (
            <div
              role="alert"
              className="border-b border-red-500/20 bg-red-500/10 px-4 py-3 text-xs text-red-300"
            >
              {actionError}
            </div>
          )}

          <div className="max-h-[420px] overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-zinc-500">
                <LoaderCircle size={16} className="animate-spin" />
                Loading notifications...
              </div>
            ) : error ? (
              <div className="px-4 py-10 text-center text-sm text-red-400">
                {error}
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell
                  size={24}
                  className="mx-auto text-zinc-700"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-medium text-zinc-300">
                  No notifications yet
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  Updates from your servers will appear here.
                </p>
              </div>
            ) : (
              notifications.map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  responding={
                    respondingInvitationId === notification.related_id
                  }
                  onClick={() => void handleNotificationClick(notification)}
                  onRespond={(accept) =>
                    void handleInvitationResponse(notification, accept)
                  }
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
