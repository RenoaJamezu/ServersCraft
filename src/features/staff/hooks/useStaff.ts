import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import type { StaffMember } from "../types";

interface UseStaffOptions {
  serverId: string | undefined;
  enabled?: boolean;
}

function getStaffActionError(error: unknown): string {
  if (error instanceof Error) return error.message;

  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return "Something went wrong while updating staff.";
}

export function useStaff({ serverId, enabled = true }: UseStaffOptions) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const userId = user?.id;

  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [changingRoleId, setChangingRoleId] = useState<string | null>(null);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);

  const mutationInProgressRef = useRef(false);
  const currentContextRef = useRef("");

  const operationContext = `${userId ?? ""}:${serverId ?? ""}`;
  currentContextRef.current = operationContext;

  const queryKey = useMemo(
    () => ["server-staff", userId, serverId] as const,
    [userId, serverId],
  );

  const staffQuery = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId && enabled),
    queryFn: async () => {
      if (!serverId || !userId) {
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
    if (!serverId || !userId || !enabled) return;

    await staffQuery.refetch();
  }, [serverId, userId, enabled, staffQuery.refetch]);

  // Keep cached staff data synchronized with invitation responses.
  useEffect(() => {
    if (!serverId || !enabled || !userId) return;

    let active = true;

    const channel = supabase
      .channel(`server-staff-notifications-${serverId}-${userId}`)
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
  }, [serverId, enabled, userId, queryClient, queryKey]);

  // Reset transient state when the account or server changes.
  useEffect(() => {
    setActionError(null);
    setSuccessMessage(null);
    setChangingRoleId(null);
    setRemovingUserId(null);
  }, [operationContext]);

  // Automatically dismiss success messages.
  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage(null);
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const changeStaffRole = useCallback(
    async (targetUserId: string, roleId: string) => {
      if (!serverId || !userId || !enabled || mutationInProgressRef.current) {
        return false;
      }

      const context = operationContext;
      const targetQueryKey = queryKey;

      mutationInProgressRef.current = true;
      setChangingRoleId(targetUserId);
      setActionError(null);
      setSuccessMessage(null);

      try {
        const { error: updateError } = await supabase.rpc(
          "change_server_staff_role",
          {
            p_server_id: serverId,
            p_user_id: targetUserId,
            p_role_id: roleId,
          },
        );

        if (updateError) throw updateError;

        await queryClient.invalidateQueries({
          queryKey: targetQueryKey,
        });

        if (currentContextRef.current === context) {
          setSuccessMessage("Staff role updated successfully.");
        }

        return true;
      } catch (error) {
        if (currentContextRef.current === context) {
          setActionError(getStaffActionError(error));
        }

        return false;
      } finally {
        mutationInProgressRef.current = false;

        if (currentContextRef.current === context) {
          setChangingRoleId(null);
        }
      }
    },
    [serverId, userId, enabled, operationContext, queryKey, queryClient],
  );

  const removeStaff = useCallback(
    async (targetUserId: string) => {
      if (!serverId || !userId || !enabled || mutationInProgressRef.current) {
        return false;
      }

      const context = operationContext;
      const targetQueryKey = queryKey;

      mutationInProgressRef.current = true;
      setRemovingUserId(targetUserId);
      setActionError(null);
      setSuccessMessage(null);

      try {
        const { error: removeError } = await supabase.rpc(
          "remove_server_staff",
          {
            p_server_id: serverId,
            p_user_id: targetUserId,
          },
        );

        if (removeError) throw removeError;

        await queryClient.invalidateQueries({
          queryKey: targetQueryKey,
        });

        if (currentContextRef.current === context) {
          setSuccessMessage("Staff member removed successfully.");
        }

        return true;
      } catch (error) {
        if (currentContextRef.current === context) {
          setActionError(getStaffActionError(error));
        }

        return false;
      } finally {
        mutationInProgressRef.current = false;

        if (currentContextRef.current === context) {
          setRemovingUserId(null);
        }
      }
    },
    [serverId, userId, enabled, operationContext, queryKey, queryClient],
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
