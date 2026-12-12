
import { useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../../utils/supabase";

export type ServerWorkspaceRecord = {
  id: string;
  owner_user_id: string;
  name: string;
  slug: string;
  description: string | null;
  payment_enabled: boolean;
  currency_code: string;
  timezone: string;
  status: string;
  created_at: string;
};

type ServerWorkspaceData = {
  server: ServerWorkspaceRecord;
  isStaff: boolean;
};

const SERVER_WORKSPACE_COLUMNS =
  "id, owner_user_id, name, slug, description, payment_enabled, currency_code, timezone, status, created_at";

function getErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }

  return "Unable to load this server.";
}

export function useServerWorkspace(
  serverId: string | undefined,
  userId: string | undefined,
) {
  const queryClient = useQueryClient();
  const queryKey = ["server-workspace", serverId, userId] as const;

  const {
    data,
    isPending,
    error: queryError,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId),
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerWorkspaceData> => {
      if (!serverId || !userId) {
        throw new Error("Invalid server address.");
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select(SERVER_WORKSPACE_COLUMNS)
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error(
          "This server doesn't exist or you don't have permission to access it.",
        );
      }

      const server = serverData as ServerWorkspaceRecord;

      if (server.owner_user_id === userId) {
        return {
          server,
          isStaff: false,
        };
      }

      const { data: staffAssignment, error: staffError } = await supabase.rpc(
        "has_server_staff_assignment",
        {
          p_server_id: serverId,
        },
      );

      if (staffError) throw staffError;

      return {
        server,
        isStaff: staffAssignment === true,
      };
    },
  });

  const server = data?.server ?? null;
  const isStaff = data?.isStaff ?? false;

  // Keep workspace details synchronized with server changes.
  useEffect(() => {
    if (!serverId) return;

    let active = true;

    const refreshSilently = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`server-workspace-${serverId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        refreshSilently,
      )
      .subscribe((status) => {
        if (active && (status === "CHANNEL_ERROR" || status === "TIMED_OUT")) {
          console.error(
            "Server workspace realtime subscription failed:",
            status,
          );
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId, userId]);

  // Refresh quietly when the user returns to this browser tab.
  useEffect(() => {
    if (!serverId) return;

    function handleVisibilityChange() {
      if (
        document.visibilityState === "visible" &&
        queryClient.isFetching({ queryKey }) === 0
      ) {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, serverId, userId]);

  return {
    server,
    isStaff,
    loading: Boolean(serverId && userId && isPending),
    error: queryError ? getErrorMessage(queryError) : "",
  };
}
