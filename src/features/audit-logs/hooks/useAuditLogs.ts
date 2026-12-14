
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";

export type AuditLogRecord = {
  id: number;
  server_id: string | null;
  actor_user_id: string | null;
  actor_username: string | null;
  target_user_id: string | null;
  target_username: string | null;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
};

type ServerInfo = {
  id: string;
  name: string;
  owner_user_id: string;
};

type AuditLogsData = {
  server: ServerInfo;
  logs: AuditLogRecord[];
  total: number;
};

type PermissionRecord = {
  permission_key: string;
};

const PAGE_SIZE = 8;

const AUDIT_LOG_COLUMNS = [
  "id",
  "server_id",
  "actor_user_id",
  "actor_username",
  "target_user_id",
  "target_username",
  "action",
  "entity_type",
  "entity_id",
  "summary",
  "old_data",
  "new_data",
  "metadata",
  "created_at",
].join(", ");

const SEARCHABLE_COLUMNS = [
  "actor_username",
  "target_username",
  "action",
  "entity_type",
  "entity_id",
  "summary",
] as const;

function escapeLikePattern(value: string) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function escapePostgrestValue(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function buildSearchFilter(value: string) {
  const pattern = `%${escapeLikePattern(value)}%`;
  const quotedPattern = `"${escapePostgrestValue(pattern)}"`;

  return SEARCHABLE_COLUMNS.map(
    (column) => `${column}.ilike.${quotedPattern}`,
  ).join(",");
}

export function useAuditLogs() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const userId = user?.id;

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("all");
  const [page, setPage] = useState(1);

  const normalizedSearch = useMemo(() => search.trim().slice(0, 100), [search]);

  const queryKey = useMemo(
    () =>
      ["audit-logs", userId, serverId, normalizedSearch, action, page] as const,
    [userId, serverId, normalizedSearch, action, page],
  );

  const updateSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const updateAction = useCallback((value: string) => {
    setAction(value);
    setPage(1);
  }, []);

  const { data, error, isPending, isFetching } = useQuery({
    queryKey,
    enabled: Boolean(serverId && userId),
    queryFn: async (): Promise<AuditLogsData> => {
      if (!serverId || !userId) {
        throw new Error(
          !userId
            ? "You must be logged in to access audit logs."
            : "Server information is missing.",
        );
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, owner_user_id")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error("Server not found or access denied.");
      }

      const isOwner = serverData.owner_user_id === userId;

      if (!isOwner) {
        const [
          { data: permissionsData, error: permissionsError },
          { data: platformPermission, error: platformError },
        ] = await Promise.all([
          supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          }),
          supabase.rpc("has_platform_permission", {
            p_permission: "audit_logs.view",
          }),
        ]);

        if (permissionsError) throw permissionsError;
        if (platformError) throw platformError;

        const hasServerPermission = (
          (permissionsData ?? []) as PermissionRecord[]
        ).some((permission) => permission.permission_key === "audit_logs.view");

        if (!hasServerPermission && platformPermission !== true) {
          throw new Error("You do not have permission to view audit logs.");
        }
      }

      const from = (page - 1) * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let request = supabase
        .from("audit_logs")
        .select(AUDIT_LOG_COLUMNS, { count: "exact" })
        .eq("server_id", serverId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(from, to);

      if (action !== "all") {
        request = request.eq("action", action);
      }

      if (normalizedSearch) {
        request = request.or(buildSearchFilter(normalizedSearch));
      }

      const { data: logs, error: logsError, count } = await request;

      if (logsError) throw logsError;

      return {
        server: serverData,
        logs: (logs ?? []) as unknown as AuditLogRecord[],
        total: count ?? 0,
      };
    },
  });

  useEffect(() => {
    if (!serverId || !userId) return;

    let active = true;

    const invalidateAuditLogs = () => {
      if (!active) return;

      void queryClient.invalidateQueries({
        queryKey: ["audit-logs", userId, serverId],
      });
    };

    const channel = supabase
      .channel(`audit-logs-${serverId}-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "audit_logs",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateAuditLogs,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Audit logs realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId, userId]);

  useEffect(() => {
    if (!serverId || !userId) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({
          queryKey: ["audit-logs", userId, serverId],
        });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, serverId, userId]);

  const total = data?.total ?? 0;

  return {
    server: data?.server ?? null,
    logs: data?.logs ?? [],
    total,
    page,
    setPage,
    pageSize: PAGE_SIZE,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    search,
    setSearch: updateSearch,
    action,
    setAction: updateAction,
    loading: Boolean(serverId && userId && isPending),
    fetching: isFetching,
    error: error
      ? error instanceof Error
        ? error.message
        : "Unable to load audit logs."
      : null,
  };
}
