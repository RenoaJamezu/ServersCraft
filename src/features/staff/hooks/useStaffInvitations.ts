import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../../utils/supabase";

export interface StaffInvitation {
  invitation_id: string;
  invited_user_id: string;
  username: string;
  role_id: string;
  role_name: string;
  invited_at: string;
}

interface UseStaffInvitationsOptions {
  serverId: string | undefined;
  userId?: string;
  enabled?: boolean;
}

const INVITATION_REFRESH_INTERVAL = 15_000;

export function useStaffInvitations({
  serverId,
  userId,
  enabled = true,
}: UseStaffInvitationsOptions) {
  const queryClient = useQueryClient();

  const [sending, setSending] = useState(false);
  const [cancellingInvitationId, setCancellingInvitationId] = useState<
    string | null
  >(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const queryKey = ["server-staff-invitations", serverId] as const;

  const invitationsQuery = useQuery({
    queryKey,
    enabled: Boolean(serverId && enabled),
    queryFn: async () => {
      if (!serverId) {
        throw new Error("Server could not be identified.");
      }

      const { data, error } = await supabase.rpc(
        "list_server_staff_invitations",
        {
          p_server_id: serverId,
        },
      );

      if (error) throw error;

      return (data ?? []) as StaffInvitation[];
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const invitations = invitationsQuery.data ?? [];
  const loading = invitationsQuery.isLoading;
  const error = invitationsQuery.error?.message ?? null;

  const loadInvitations = useCallback(async () => {
    if (!serverId || !enabled) return;

    await invitationsQuery.refetch();
  }, [serverId, enabled, invitationsQuery.refetch]);

  useEffect(() => {
    if (!serverId || !enabled) return;

    let active = true;

    const refreshInvitations = () => {
      if (!active) return;

      void queryClient.refetchQueries({
        queryKey: ["server-staff-invitations", serverId],
        type: "active",
      });
    };

    let channel = supabase.channel(`staff-invitations-${serverId}`).on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "server_staff_invitations",
        filter: `server_id=eq.${serverId}`,
      },
      refreshInvitations,
    );

    if (userId) {
      channel = channel.on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_user_id=eq.${userId}`,
        },
        (payload) => {
          if (!active) return;

          const notification = payload.new as {
            server_id?: string;
            notification_type?: string;
          };

          if (
            notification.server_id === serverId &&
            ["staff_invitation_accepted", "staff_invitation_rejected"].includes(
              notification.notification_type ?? "",
            )
          ) {
            refreshInvitations();
          }
        },
      );
    }

    channel = channel.subscribe((status) => {
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        console.error("Staff invitation subscription failed:", status);
      }
    });

    // Poll independently of userId so the owner list still refreshes.
    const intervalId = window.setInterval(
      refreshInvitations,
      INVITATION_REFRESH_INTERVAL,
    );

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshInvitations();
      }
    };

    window.addEventListener("focus", refreshInvitations);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener("focus", refreshInvitations);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [serverId, userId, enabled, queryClient]);

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const sendInvitation = useCallback(
    async (invitedUserId: string, roleId: string): Promise<boolean> => {
      if (!serverId || !enabled) return false;

      setSending(true);
      setActionError(null);
      setSuccessMessage(null);

      const { error: inviteError } = await supabase.rpc(
        "create_server_staff_invitation",
        {
          p_server_id: serverId,
          p_user_id: invitedUserId,
          p_role_id: roleId,
        },
      );

      if (inviteError) {
        setActionError(inviteError.message);
        setSending(false);
        return false;
      }

      await loadInvitations();
      setSuccessMessage("Staff invitation sent successfully.");
      setSending(false);

      return true;
    },
    [serverId, enabled, loadInvitations],
  );

  const cancelInvitation = useCallback(
    async (invitationId: string): Promise<boolean> => {
      if (!serverId || !enabled) return false;

      setCancellingInvitationId(invitationId);
      setActionError(null);
      setSuccessMessage(null);

      const { data, error: cancelError } = await supabase.rpc(
        "cancel_server_staff_invitation",
        {
          p_invitation_id: invitationId,
        },
      );

      if (cancelError) {
        setActionError(cancelError.message);
        setCancellingInvitationId(null);
        return false;
      }

      if (data !== true) {
        setActionError("This invitation could not be cancelled.");
        setCancellingInvitationId(null);
        return false;
      }

      await loadInvitations();
      setSuccessMessage("Staff invitation cancelled.");
      setCancellingInvitationId(null);

      return true;
    },
    [serverId, enabled, loadInvitations],
  );

  const clearMessages = useCallback(() => {
    setActionError(null);
    setSuccessMessage(null);
  }, []);

  return {
    invitations,
    loading,
    sending,
    cancellingInvitationId,
    error,
    actionError,
    successMessage,
    loadInvitations,
    sendInvitation,
    cancelInvitation,
    setActionError,
    setSuccessMessage,
    clearMessages,
  };
}
