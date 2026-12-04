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

export function useServerWorkspace(serverId: string | undefined) {
  const queryClient = useQueryClient();
  const queryKey = ["server-workspace", serverId] as const;

  const {
    data: server = null,
    isPending,
    error: queryError,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<ServerWorkspaceRecord> => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const { data, error } = await supabase
        .from("servers")
        .select(SERVER_WORKSPACE_COLUMNS)
        .eq("id", serverId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error(
          "This server doesn't exist or you don't have permission to access it.",
        );
      }

      return data as ServerWorkspaceRecord;
    },
  });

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
  }, [queryClient, serverId]);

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
  }, [queryClient, serverId]);

  return {
    server,
    loading: Boolean(serverId && isPending),
    error: queryError ? getErrorMessage(queryError) : "",
  };
}
