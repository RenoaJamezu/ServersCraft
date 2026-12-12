
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useOutletContext, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import { showError, showSuccess } from "../../../utils/toast";

import {
  getErrorMessage,
  type ApplicationAnswer,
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

type JoinRequestsOutletContext = {
  can: (permission: string) => boolean;
};

function normalizeApplicationAnswers(value: unknown): ApplicationAnswer[] {
  if (!Array.isArray(value)) return [];

  return value as ApplicationAnswer[];
}

function normalizeJoinRequests(value: unknown): JoinRequest[] {
  if (!Array.isArray(value)) return [];

  return value.map((request) => {
    const record = request as JoinRequest & {
      application_answers?: unknown;
    };

    return {
      ...record,
      application_answers: normalizeApplicationAnswers(
        record.application_answers,
      ),
    };
  });
}

export function useJoinRequests() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const { can } = useOutletContext<JoinRequestsOutletContext>();
  const queryClient = useQueryClient();

  const canApprove = can("join_requests.approve");
  const canReject = can("join_requests.reject");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(
    null,
  );
  const [rejectionReason, setRejectionReason] = useState("");

  const queryKey = useMemo(
    () => ["join-requests", user?.id, serverId] as const,
    [user?.id, serverId],
  );

  const contextKey = `${user?.id ?? ""}:${serverId ?? ""}`;
  const currentContextRef = useRef(contextKey);
  const processingContextsRef = useRef(new Set<string>());

  currentContextRef.current = contextKey;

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
        supabase.rpc("list_server_join_requests_v2", {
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
        requests: normalizeJoinRequests(requestsResult.data),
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
          console.error(
            "Join requests realtime subscription failed:",
            status,
          );
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, queryKey, serverId, user?.id]);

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
  }, [queryClient, queryKey, serverId, user?.id]);

  // Reset transient actions when changing account or server.
  useEffect(() => {
    setProcessingId(null);
    setPendingAction(null);
    setRejectionReason("");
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
          .includes(normalizedSearch) ||
        request.application_answers.some((answer) =>
          answer.prompt.toLowerCase().includes(normalizedSearch),
        );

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

  const openActionConfirmation = useCallback(
    (request: JoinRequest, action: "approve" | "reject") => {
      if (processingId || request.status !== "pending") return;

      if (action === "approve" && !canApprove) return;
      if (action === "reject" && !canReject) return;

      setPendingAction({ request, action });
      setRejectionReason("");
    },
    [processingId, canApprove, canReject],
  );

  const cancelActionConfirmation = useCallback(() => {
    if (processingId) return;

    setPendingAction(null);
    setRejectionReason("");
  }, [processingId]);

  const handleAction = useCallback(
    async (request: JoinRequest, action: "approve" | "reject") => {
      if (!serverId || !user?.id) return;

      if (action === "approve" && !canApprove) {
        showError("You don't have permission to approve join requests.");
        return;
      }

      if (action === "reject" && !canReject) {
        showError("You don't have permission to reject join requests.");
        return;
      }

      const operationContext = contextKey;

      if (processingContextsRef.current.has(operationContext)) return;

      if (request.status !== "pending") {
        showError("This application is no longer pending.");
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
        showError("A rejection reason is required.");
        return;
      }

      if (action === "reject" && reason.length > 500) {
        showError("The rejection reason must not exceed 500 characters.");
        return;
      }

      processingContextsRef.current.add(operationContext);
      setProcessingId(request.request_id);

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

        await queryClient.invalidateQueries({ queryKey });

        if (currentContextRef.current === operationContext) {
          setPendingAction(null);
          setRejectionReason("");

          showSuccess(
            action === "approve"
              ? `${request.minecraft_username} has been approved.`
              : `${request.minecraft_username}'s application has been rejected.`,
          );
        }
      } catch (err) {
        console.error(`Unable to ${action} join request:`, err);

        if (currentContextRef.current === operationContext) {
          showError(`Unable to ${action} application`, getErrorMessage(err));
        }
      } finally {
        processingContextsRef.current.delete(operationContext);

        if (currentContextRef.current === operationContext) {
          setProcessingId(null);
        }
      }
    },
    [
      contextKey,
      canApprove,
      canReject,
      pendingAction,
      openActionConfirmation,
      rejectionReason,
      queryClient,
      queryKey,
      serverId,
      user?.id,
    ],
  );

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
    pendingAction,
    rejectionReason,
    setRejectionReason,
    openActionConfirmation,
    cancelActionConfirmation,
    loadData,
    filteredRequests,
    stats,
    canApprove,
    canReject,
    handleAction,
  };
}
