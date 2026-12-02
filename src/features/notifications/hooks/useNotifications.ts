import { useCallback, useEffect, useState } from "react";
import { supabase } from "../../../utils/supabase";
import { useAuth } from "../../../contexts/AuthContext";

export type NotificationType =
  | "join_request_received"
  | "join_request_approved"
  | "join_request_rejected"
  | "payment_submitted"
  | "payment_approved"
  | "payment_rejected";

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

const NOTIFICATION_LIMIT = 30;

export function useNotifications() {
  const { user } = useAuth();

  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    setLoading(true);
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

      setNotifications((notificationsResult.data ?? []) as UserNotification[]);
      setUnreadCount(unreadResult.count ?? 0);
    } catch (err) {
      console.error("Unable to load notifications:", err);
      setError("Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    let active = true;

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
        () => {
          if (active) void loadNotifications();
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
      void supabase.removeChannel(channel);
    };
  }, [user?.id, loadNotifications]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      const { error: rpcError } = await supabase.rpc("mark_notification_read", {
        p_notification_id: notificationId,
      });

      if (rpcError) {
        console.error("Unable to mark notification as read:", rpcError);
        return false;
      }

      await loadNotifications();
      return true;
    },
    [loadNotifications],
  );

  const markAllAsRead = useCallback(async () => {
    const { error: rpcError } = await supabase.rpc(
      "mark_all_notifications_read",
    );

    if (rpcError) {
      console.error("Unable to mark all notifications as read:", rpcError);
      return false;
    }

    await loadNotifications();
    return true;
  }, [loadNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    refresh: loadNotifications,
  };
}
