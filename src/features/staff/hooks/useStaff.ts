import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../../utils/supabase";
import { useAuth } from "../../../contexts/AuthContext";
import type { StaffMember } from "../types";

interface UseStaffOptions {
  serverId: string | undefined;
  enabled?: boolean;
}

export function useStaff({ serverId, enabled = true }: UseStaffOptions) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [changingRoleId, setChangingRoleId] = useState<string | null>(null);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);

  const queryKey = ["server-staff", serverId] as const;

  const staffQuery = useQuery({
    queryKey,
    enabled: Boolean(serverId && enabled),
    queryFn: async () => {
      if (!serverId) {
        throw new Error("Server could not be identified.");
      }

      const { data, error } = await supabase.rpc("list_server_staff", {
        p_server_id: serverId,
      });

      if (error) throw error;

      return (data ?? []) as StaffMember[];
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const staff = staffQuery.data ?? [];
  const loading = staffQuery.isLoading;
  const error = staffQuery.error?.message ?? null;

  const loadStaff = useCallback(async () => {
    if (!serverId || !enabled) return;

    await staffQuery.refetch();
  }, [serverId, enabled, staffQuery.refetch]);

  // Keep cached staff data synchronized with invitation responses.
  useEffect(() => {
    if (!serverId || !enabled || !user?.id) return;

    let active = true;

    const channel = supabase
      .channel(`server-staff-notifications-${serverId}-${user.id}`)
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

          const notification = payload.new as {
            server_id?: string;
            notification_type?: string;
          };

          if (
            notification.server_id !== serverId ||
            ![
              "staff_invitation_accepted",
              "staff_invitation_rejected",
            ].includes(notification.notification_type ?? "")
          ) {
            return;
          }

          void queryClient.invalidateQueries({ queryKey });
        },
      )
      .subscribe();

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [serverId, enabled, user?.id, queryClient]);

  // Automatically dismiss success messages.
  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const changeStaffRole = useCallback(
    async (userId: string, roleId: string) => {
      if (!serverId) return false;

      setChangingRoleId(userId);
      setActionError(null);
      setSuccessMessage(null);

      const { error: updateError } = await supabase.rpc(
        "change_server_staff_role",
        {
          p_server_id: serverId,
          p_user_id: userId,
          p_role_id: roleId,
        },
      );

      if (updateError) {
        setActionError(updateError.message);
        setChangingRoleId(null);
        return false;
      }

      await loadStaff();
      setSuccessMessage("Staff role updated successfully.");
      setChangingRoleId(null);

      return true;
    },
    [serverId, loadStaff],
  );

  const removeStaff = useCallback(
    async (userId: string) => {
      if (!serverId) return false;

      setRemovingUserId(userId);
      setActionError(null);
      setSuccessMessage(null);

      const { error: removeError } = await supabase.rpc("remove_server_staff", {
        p_server_id: serverId,
        p_user_id: userId,
      });

      if (removeError) {
        setActionError(removeError.message);
        setRemovingUserId(null);
        return false;
      }

      await loadStaff();
      setSuccessMessage("Staff member removed successfully.");
      setRemovingUserId(null);

      return true;
    },
    [serverId, loadStaff],
  );

  const clearMessages = useCallback(() => {
    setActionError(null);
    setSuccessMessage(null);
  }, []);

  return {
    staff,
    loading,
    error,
    actionError,
    successMessage,
    changingRoleId,
    removingUserId,
    loadStaff,
    changeStaffRole,
    removeStaff,
    setActionError,
    setSuccessMessage,
    clearMessages,
  };
}
