
import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "../../../utils/supabase";
import { useAuth } from "../../../contexts/AuthContext";

export type NotificationType =
  | "join_request_received"
  | "join_request_approved"
  | "join_request_rejected"
  | "payment_submitted"
  | "payment_approved"
  | "payment_rejected"
  | "staff_invitation"
  | "staff_invitation_accepted"
  | "staff_invitation_rejected"
  | "staff_invitation_cancelled"
  | "staff_role_changed"
  | "staff_access_removed"
  | "player_warning_issued"
  | "player_warning_acknowledged"
  | "player_warning_dismissed";

export type UserNotification = {
  id: string;
  recipient_user_id: string;
  server_id: string;
  notification_type: NotificationType;
  title: string;
  message: string;
  action_url: string;
  related_id: string | null;
  created_at: string;
  read_at: string | null;
};

export type StaffInvitationResponse = "accepted" | "rejected";

const NOTIFICATION_LIMIT = 30;

function sortNotifications(items: UserNotification[]) {
  return [...items].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
}

function isPlayerWarningNotification(type: NotificationType) {
  return (
    type === "player_warning_issued" ||
    type === "player_warning_acknowledged" ||
    type === "player_warning_dismissed"
  );
}

export function useNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAllAsRead, setMarkingAllAsRead] = useState(false);
  const [respondingInvitationId, setRespondingInvitationId] = useState<
    string | null
  >(null);

  const notificationsRef = useRef<UserNotification[]>([]);
  const activeUserIdRef = useRef<string | undefined>(user?.id);
  const requestVersionRef = useRef(0);
  const markingAllAsReadRef = useRef(false);
  const respondingInvitationIdRef = useRef<string | null>(null);

  const updateNotifications = useCallback(
    (updater: (current: UserNotification[]) => UserNotification[]) => {
      const next = updater(notificationsRef.current);
      notificationsRef.current = next;
      setNotifications(next);
    },
    [],
  );

  const loadNotifications = useCallback(
    async (silent = false) => {
      const userId = user?.id;

      if (!userId) {
        notificationsRef.current = [];
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        setError(null);
        return;
      }

      const requestVersion = ++requestVersionRef.current;

      if (!silent) {
        setLoading(true);
      }

      try {
        const [notificationsResult, unreadResult] = await Promise.all([
          supabase
            .from("notifications")
            .select(
              "id, recipient_user_id, server_id, notification_type, title, message, action_url, related_id, created_at, read_at",
            )
            .eq("recipient_user_id", userId)
            .order("created_at", { ascending: false })
            .limit(NOTIFICATION_LIMIT),

          supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("recipient_user_id", userId)
            .is("read_at", null),
        ]);

        if (notificationsResult.error) {
          throw notificationsResult.error;
        }

        if (unreadResult.error) {
          throw unreadResult.error;
        }

        if (
          activeUserIdRef.current !== userId ||
          requestVersionRef.current !== requestVersion
        ) {
          return;
        }

        const nextNotifications = (notificationsResult.data ??
          []) as UserNotification[];

        notificationsRef.current = nextNotifications;
        setNotifications(nextNotifications);
        setUnreadCount(unreadResult.count ?? 0);
        setError(null);
      } catch (err) {
        console.error("Unable to load notifications:", err);

        if (
          activeUserIdRef.current !== userId ||
          requestVersionRef.current !== requestVersion
        ) {
          return;
        }

        setError("Unable to load notifications.");

        if (!silent) {
          toast.error("Unable to load notifications.");
        }
      } finally {
        if (
          activeUserIdRef.current === userId &&
          requestVersionRef.current === requestVersion
        ) {
          if (!silent) {
            setLoading(false);
          }
        }
      }
    },
    [user?.id],
  );

  useEffect(() => {
    activeUserIdRef.current = user?.id;
    requestVersionRef.current += 1;

    if (!user?.id) {
      notificationsRef.current = [];
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      setError(null);
      return;
    }

    let active = true;

    const channel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        (payload) => {
          if (!active) return;

          const notification = payload.new as UserNotification;

          if (
            notificationsRef.current.some((item) => item.id === notification.id)
          ) {
            return;
          }

          updateNotifications((current) =>
            sortNotifications([notification, ...current]).slice(
              0,
              NOTIFICATION_LIMIT,
            ),
          );

          if (notification.read_at === null) {
            setUnreadCount((current) => current + 1);
          }

          if (isPlayerWarningNotification(notification.notification_type)) {
            void queryClient.invalidateQueries({
              queryKey: [
                "membership-administration",
                notification.server_id,
                user.id,
              ],
            });

            if (
              notification.notification_type === "player_warning_issued" ||
              notification.notification_type === "player_warning_dismissed"
            ) {
              void queryClient.invalidateQueries({
                queryKey: [
                  "membership-warnings",
                  user.id,
                  notification.server_id,
                ],
              });
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        (payload) => {
          if (!active) return;

          const updated = payload.new as UserNotification;
          const existing = notificationsRef.current.find(
            (item) => item.id === updated.id,
          );

          if (existing) {
            updateNotifications((current) =>
              sortNotifications(
                current.map((item) =>
                  item.id === updated.id ? updated : item,
                ),
              ),
            );

            if (existing.read_at === null && updated.read_at !== null) {
              setUnreadCount((current) => Math.max(0, current - 1));
            } else if (existing.read_at !== null && updated.read_at === null) {
              setUnreadCount((current) => current + 1);
            }

            return;
          }

          const oldNotification = payload.old as Partial<UserNotification>;

          if (
            "read_at" in oldNotification &&
            oldNotification.read_at === null &&
            updated.read_at !== null
          ) {
            setUnreadCount((current) => Math.max(0, current - 1));
          } else if (
            "read_at" in oldNotification &&
            oldNotification.read_at !== null &&
            updated.read_at === null
          ) {
            setUnreadCount((current) => current + 1);
          }

          if (
            !notificationsRef.current.some((item) => item.id === updated.id) &&
            updated.created_at >=
            (notificationsRef.current.at(-1)?.created_at ?? "")
          ) {
            updateNotifications((current) =>
              sortNotifications([updated, ...current]).slice(
                0,
                NOTIFICATION_LIMIT,
              ),
            );
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        (payload) => {
          if (!active) return;

          const deleted = payload.old as Partial<UserNotification>;

          if (!deleted.id) return;

          const existing = notificationsRef.current.find(
            (item) => item.id === deleted.id,
          );

          if (!existing) return;

          updateNotifications((current) =>
            current.filter((item) => item.id !== deleted.id),
          );

          if (existing.read_at === null) {
            setUnreadCount((current) => Math.max(0, current - 1));
          }
        },
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Notification subscription failed:", status);
        }
      });

    void loadNotifications();

    return () => {
      active = false;
      requestVersionRef.current += 1;
      void supabase.removeChannel(channel);
    };
  }, [user?.id, loadNotifications, updateNotifications, queryClient]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      const notification = notificationsRef.current.find(
        (item) => item.id === notificationId,
      );

      if (!notification || notification.read_at !== null) {
        return true;
      }

      const readAt = new Date().toISOString();

      updateNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, read_at: readAt } : item,
        ),
      );

      setUnreadCount((current) => Math.max(0, current - 1));

      const { error: rpcError } = await supabase.rpc("mark_notification_read", {
        p_notification_id: notificationId,
      });

      if (rpcError) {
        console.error("Unable to mark notification as read:", rpcError);
        toast.error("Unable to mark notification as read.");

        await loadNotifications(true);
        return false;
      }

      return true;
    },
    [loadNotifications, updateNotifications],
  );

  const markAllAsRead = useCallback(async () => {
    if (!user?.id || markingAllAsReadRef.current) {
      return false;
    }

    markingAllAsReadRef.current = true;
    setMarkingAllAsRead(true);

    try {
      const { data, error: queryError } = await supabase
        .from("notifications")
        .select("id")
        .eq("recipient_user_id", user.id)
        .is("read_at", null);

      if (queryError) {
        throw queryError;
      }

      const unreadIds = (data ?? []).map((item) => item.id);

      if (unreadIds.length === 0) {
        setUnreadCount(0);
        return true;
      }

      const readAt = new Date().toISOString();

      updateNotifications((current) =>
        current.map((item) =>
          item.read_at === null ? { ...item, read_at: readAt } : item,
        ),
      );
      setUnreadCount(0);

      const results = await Promise.all(
        unreadIds.map((notificationId) =>
          supabase.rpc("mark_notification_read", {
            p_notification_id: notificationId,
          }),
        ),
      );

      const failedResult = results.find((result) => result.error);

      if (failedResult?.error) {
        throw failedResult.error;
      }

      return true;
    } catch (err) {
      console.error("Unable to mark all notifications as read:", err);
      toast.error("Unable to mark all notifications as read.");

      await loadNotifications(true);
      return false;
    } finally {
      markingAllAsReadRef.current = false;
      setMarkingAllAsRead(false);
    }
  }, [user?.id, loadNotifications, updateNotifications]);

  const respondToStaffInvitation = useCallback(
    async (
      notification: UserNotification,
      accept: boolean,
    ): Promise<StaffInvitationResponse | null> => {
      if (
        notification.notification_type !== "staff_invitation" ||
        !notification.related_id
      ) {
        toast.error("This staff invitation is invalid or unavailable.");
        return null;
      }

      if (respondingInvitationIdRef.current) {
        return null;
      }

      respondingInvitationIdRef.current = notification.related_id;
      setRespondingInvitationId(notification.related_id);

      try {
        const { data, error: rpcError } = await supabase.rpc(
          "respond_server_staff_invitation",
          {
            p_invitation_id: notification.related_id,
            p_accept: accept,
          },
        );

        if (rpcError) {
          throw rpcError;
        }

        if (data !== "accepted" && data !== "rejected") {
          throw new Error("The server returned an unexpected response.");
        }

        const { error: readError } = await supabase.rpc(
          "mark_notification_read",
          {
            p_notification_id: notification.id,
          },
        );

        if (readError) {
          console.error(
            "Invitation response succeeded, but notification could not be marked as read:",
            readError,
          );
        }

        toast.success(
          data === "accepted"
            ? "Staff invitation accepted."
            : "Staff invitation rejected.",
        );

        await loadNotifications(true);
        return data;
      } catch (err) {
        console.error("Unable to respond to staff invitation:", err);

        toast.error(
          err instanceof Error
            ? err.message
            : "Unable to respond to the staff invitation. It may have already been handled.",
        );

        await loadNotifications(true);
        return null;
      } finally {
        respondingInvitationIdRef.current = null;
        setRespondingInvitationId(null);
      }
    },
    [loadNotifications],
  );

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markingAllAsRead,
    respondingInvitationId,
    markAsRead,
    markAllAsRead,
    respondToStaffInvitation,
    refresh: loadNotifications,
  };
}
