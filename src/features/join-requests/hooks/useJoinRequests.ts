import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import {
  getErrorMessage,
  type JoinRequest,
  type ServerRecord,
  type StatusFilter,
} from "../utils/joinRequestHelpers";

type JoinRequestsData = {
  server: ServerRecord;
  requests: JoinRequest[];
};

type PendingAction = {
  request: JoinRequest;
  action: "approve" | "reject";
};

export function useJoinRequests() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState("");

  const queryKey = ["join-requests", user?.id, serverId] as const;

  const {
    data,
    error: queryError,
    isPending,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(user?.id && serverId),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<JoinRequestsData> => {
      if (!serverId) {
        throw new Error("Invalid server address.");
      }

      const [serverResult, requestsResult] = await Promise.all([
        supabase
          .from("servers")
          .select("id, name")
          .eq("id", serverId)
          .maybeSingle(),
        supabase.rpc("list_server_join_requests", {
          p_server_id: serverId,
        }),
      ]);

      if (serverResult.error) throw serverResult.error;
      if (requestsResult.error) throw requestsResult.error;

      if (!serverResult.data) {
        throw new Error(
          "This server doesn't exist or you don't have permission to access it.",
        );
      }

      return {
        server: serverResult.data as ServerRecord,
        requests: (requestsResult.data ?? []) as JoinRequest[],
      };
    },
  });

  const server = data?.server ?? null;
  const requests = data?.requests ?? [];

  const loadData = useCallback(async () => {
    if (!user?.id || !serverId) return;

    await refetch();
  }, [refetch, serverId, user?.id]);

  // Keep join requests synchronized with database changes.
  useEffect(() => {
    if (!serverId || !user?.id) return;

    let active = true;

    const invalidateRequests = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`join-requests-page-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_join_requests",
          filter: `server_id=eq.${serverId}`,
        },
        invalidateRequests,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        invalidateRequests,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Join requests realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId, user?.id]);

  // Refresh quietly when the user returns to the browser tab.
  useEffect(() => {
    if (!serverId || !user?.id) return;

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        void queryClient.invalidateQueries({ queryKey });
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [queryClient, serverId, user?.id]);

  // Reset transient actions when changing account or server.
  useEffect(() => {
    setProcessingId(null);
    setPendingAction(null);
    setRejectionReason("");
    setActionError("");
    setActionSuccess("");
  }, [serverId, user?.id]);

  const filteredRequests = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return requests.filter((request) => {
      const matchesStatus =
        statusFilter === "all" || request.status === statusFilter;

      const matchesSearch =
        !normalizedSearch ||
        request.applicant_username.toLowerCase().includes(normalizedSearch) ||
        request.minecraft_username.toLowerCase().includes(normalizedSearch) ||
        (request.discord_username ?? "")
          .toLowerCase()
          .includes(normalizedSearch) ||
        (request.rejection_reason ?? "")
          .toLowerCase()
          .includes(normalizedSearch);

      return matchesStatus && matchesSearch;
    });
  }, [requests, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: requests.length,
      pending: requests.filter((request) => request.status === "pending")
        .length,
      approved: requests.filter((request) => request.status === "approved")
        .length,
      rejected: requests.filter((request) => request.status === "rejected")
        .length,
    }),
    [requests],
  );

  const openActionConfirmation = (
    request: JoinRequest,
    action: "approve" | "reject",
  ) => {
    if (processingId || request.status !== "pending") return;

    setActionError("");
    setActionSuccess("");
    setPendingAction({ request, action });
    setRejectionReason("");
  };

  const cancelActionConfirmation = () => {
    if (processingId) return;

    setPendingAction(null);
    setRejectionReason("");
  };

  const handleAction = async (
    request: JoinRequest,
    action: "approve" | "reject",
  ) => {
    if (!serverId || !user?.id || processingId) return;

    if (request.status !== "pending") {
      setActionError("This application is no longer pending.");
      return;
    }

    if (
      !pendingAction ||
      pendingAction.request.request_id !== request.request_id ||
      pendingAction.action !== action
    ) {
      openActionConfirmation(request, action);
      return;
    }

    const reason = rejectionReason.trim();

    if (action === "reject" && !reason) {
      setActionError("Please provide a reason for rejecting this application.");
      return;
    }

    if (action === "reject" && reason.length > 500) {
      setActionError("The rejection reason must not exceed 500 characters.");
      return;
    }

    setProcessingId(request.request_id);
    setActionError("");
    setActionSuccess("");

    try {
      if (action === "approve") {
        const { error: rpcError } = await supabase.rpc(
          "approve_server_join_request",
          {
            p_request_id: request.request_id,
          },
        );

        if (rpcError) throw rpcError;
      } else {
        const { error: rpcError } = await supabase.rpc(
          "reject_server_join_request",
          {
            p_request_id: request.request_id,
            p_rejection_reason: reason,
          },
        );

        if (rpcError) throw rpcError;
      }

      setPendingAction(null);
      setRejectionReason("");
      setActionSuccess(
        action === "approve"
          ? `${request.minecraft_username} has been approved.`
          : `${request.minecraft_username}'s application has been rejected.`,
      );

      await queryClient.invalidateQueries({ queryKey });
      await loadData();
    } catch (err) {
      console.error(`Unable to ${action} join request:`, err);
      setActionError(getErrorMessage(err));
    } finally {
      setProcessingId(null);
    }
  };

  return {
    serverId,
    server,
    requests,
    loading: Boolean(serverId && user?.id && isPending),
    error: queryError
      ? getErrorMessage(queryError)
      : !serverId
        ? "Invalid server address."
        : "",
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    processingId,
    actionError,
    actionSuccess,
    pendingAction,
    rejectionReason,
    setRejectionReason,
    openActionConfirmation,
    cancelActionConfirmation,
    loadData,
    filteredRequests,
    stats,
    handleAction,
  };
}
