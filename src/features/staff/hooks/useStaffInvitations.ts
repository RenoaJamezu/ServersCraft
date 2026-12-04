import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

  const operationInProgressRef = useRef(false);

  const contextKey = `${userId ?? ""}:${serverId ?? ""}:${enabled}`;
  const contextRef = useRef(contextKey);
  contextRef.current = contextKey;

  const queryKey = useMemo(
    () => ["server-staff-invitations", userId, serverId] as const,
    [userId, serverId],
  );

  const invitationsQuery = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId && enabled),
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
    if (!serverId || !userId || !enabled) return;

    await invitationsQuery.refetch();
  }, [serverId, userId, enabled, invitationsQuery.refetch]);

  // Reset transient state when the account, server, or access changes.
  useEffect(() => {
    setSending(false);
    setCancellingInvitationId(null);
    setActionError(null);
    setSuccessMessage(null);
  }, [contextKey]);

  // Keep invitation data synchronized with realtime events and periodic refreshes.
  useEffect(() => {
    if (!serverId || !userId || !enabled) return;

    let active = true;

    const refreshInvitations = () => {
      if (!active || document.visibilityState === "hidden") return;

      void queryClient.invalidateQueries({
        queryKey,
        refetchType: "active",
      });
    };

    let channel = supabase
      .channel(`staff-invitations-${serverId}-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_staff_invitations",
          filter: `server_id=eq.${serverId}`,
        },
        refreshInvitations,
      )
      .on(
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
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Staff invitation subscription failed:", status);
        }
      });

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
  }, [serverId, userId, enabled, queryClient, queryKey]);

  // Automatically dismiss success messages after four seconds.
  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const sendInvitation = useCallback(
    async (invitedUserId: string, roleId: string): Promise<boolean> => {
      if (!serverId || !userId || !enabled || operationInProgressRef.current) {
        return false;
      }

      const operationContext = contextKey;
      const targetQueryKey = queryKey;

      operationInProgressRef.current = true;
      setSending(true);
      setActionError(null);
      setSuccessMessage(null);

      try {
        const { error: inviteError } = await supabase.rpc(
          "create_server_staff_invitation",
          {
            p_server_id: serverId,
            p_user_id: invitedUserId,
            p_role_id: roleId,
          },
        );

        if (inviteError) throw inviteError;

        await queryClient.invalidateQueries({
          queryKey: targetQueryKey,
        });

        if (contextRef.current !== operationContext) return false;

        setSuccessMessage("Staff invitation sent successfully.");
        return true;
      } catch (error) {
        if (contextRef.current === operationContext) {
          setActionError(
            error instanceof Error
              ? error.message
              : "Unable to send the staff invitation.",
          );
        }

        return false;
      } finally {
        operationInProgressRef.current = false;

        if (contextRef.current === operationContext) {
          setSending(false);
        }
      }
    },
    [serverId, userId, enabled, contextKey, queryKey, queryClient],
  );

  const cancelInvitation = useCallback(
    async (invitationId: string): Promise<boolean> => {
      if (!serverId || !userId || !enabled || operationInProgressRef.current) {
        return false;
      }

      const operationContext = contextKey;
      const targetQueryKey = queryKey;

      operationInProgressRef.current = true;
      setCancellingInvitationId(invitationId);
      setActionError(null);
      setSuccessMessage(null);

      try {
        const { data, error: cancelError } = await supabase.rpc(
          "cancel_server_staff_invitation",
          {
            p_invitation_id: invitationId,
          },
        );

        if (cancelError) throw cancelError;

        if (data !== true) {
          throw new Error("This invitation could not be cancelled.");
        }

        await queryClient.invalidateQueries({
          queryKey: targetQueryKey,
        });

        if (contextRef.current !== operationContext) return false;

        setSuccessMessage("Staff invitation cancelled.");
        return true;
      } catch (error) {
        if (contextRef.current === operationContext) {
          setActionError(
            error instanceof Error
              ? error.message
              : "Unable to cancel the staff invitation.",
          );
        }

        return false;
      } finally {
        operationInProgressRef.current = false;

        if (contextRef.current === operationContext) {
          setCancellingInvitationId(null);
        }
      }
    },
    [serverId, userId, enabled, contextKey, queryKey, queryClient],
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
