import { useCallback, useEffect, useState } from "react";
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
  | "staff_access_removed";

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
const NOTIFICATION_REFRESH_INTERVAL = 15_000;

export function useNotifications() {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingAllAsRead, setMarkingAllAsRead] = useState(false);
  const [respondingInvitationId, setRespondingInvitationId] = useState<
    string | null
  >(null);

  const loadNotifications = useCallback(
    async (silent = false) => {
      if (!user?.id) {
        setNotifications([]);
        setUnreadCount(0);
        setLoading(false);
        setError(null);
        return;
      }

      if (!silent) setLoading(true);
      setError(null);

      try {
        const [notificationsResult, unreadResult] = await Promise.all([
          supabase
            .from("notifications")
            .select(
              "id, recipient_user_id, server_id, notification_type, title, message, action_url, related_id, created_at, read_at",
            )
            .eq("recipient_user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(NOTIFICATION_LIMIT),

          supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("recipient_user_id", user.id)
            .is("read_at", null),
        ]);

        if (notificationsResult.error) {
          throw notificationsResult.error;
        }

        if (unreadResult.error) {
          throw unreadResult.error;
        }

        setNotifications(
          (notificationsResult.data ?? []) as UserNotification[],
        );
        setUnreadCount(unreadResult.count ?? 0);
      } catch (err) {
        console.error("Unable to load notifications:", err);
        setError("Unable to load notifications.");

        if (!silent) {
          toast.error("Unable to load notifications.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user?.id],
  );

  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    let active = true;

    const refreshSilently = () => {
      if (active) {
        void loadNotifications(true);
      }
    };

    const channel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${user.id}`,
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Notification subscription failed:", status);
        }
      });

    void loadNotifications();

    const intervalId = window.setInterval(() => {
      refreshSilently();
    }, NOTIFICATION_REFRESH_INTERVAL);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshSilently();
      }
    };

    window.addEventListener("focus", refreshSilently);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshSilently);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [user?.id, loadNotifications]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      const notification = notifications.find(
        (item) => item.id === notificationId,
      );

      if (!notification || notification.read_at !== null) {
        return true;
      }

      const readAt = new Date().toISOString();

      setNotifications((current) =>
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
    [loadNotifications, notifications],
  );

  const markAllAsRead = useCallback(async () => {
    if (!user?.id || markingAllAsRead) return false;

    setMarkingAllAsRead(true);

    try {
      const { data, error: queryError } = await supabase
        .from("notifications")
        .select("id")
        .eq("recipient_user_id", user.id)
        .is("read_at", null);

      if (queryError) throw queryError;

      const unreadIds = (data ?? []).map((item) => item.id);

      if (unreadIds.length === 0) {
        setUnreadCount(0);
        return true;
      }

      const readAt = new Date().toISOString();

      setNotifications((current) =>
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
      setMarkingAllAsRead(false);
    }
  }, [user?.id, markingAllAsRead, loadNotifications]);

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

      if (respondingInvitationId) return null;

      setRespondingInvitationId(notification.related_id);

      try {
        const { data, error: rpcError } = await supabase.rpc(
          "respond_server_staff_invitation",
          {
            p_invitation_id: notification.related_id,
            p_accept: accept,
          },
        );

        if (rpcError) throw rpcError;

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
        setRespondingInvitationId(null);
      }
    },
    [loadNotifications, respondingInvitationId],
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
