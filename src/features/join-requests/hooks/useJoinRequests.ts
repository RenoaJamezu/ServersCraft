import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "../../../utils/supabase";
import {
  getErrorMessage,
  type JoinRequest,
  type ServerRecord,
  type StatusFilter,
} from "../utils/joinRequestHelpers";

export function useJoinRequests() {
  const { serverId } = useParams<{ serverId: string }>();

  const [server, setServer] = useState<ServerRecord | null>(null);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [confirmReject, setConfirmReject] = useState<JoinRequest | null>(null);

  const requestIdRef = useRef(0);

  const loadData = useCallback(async () => {
    if (!serverId) {
      setServer(null);
      setRequests([]);
      setError("Invalid server address.");
      setLoading(false);
      return;
    }

    const requestId = ++requestIdRef.current;

    setLoading(true);
    setError("");

    try {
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

      if (requestId !== requestIdRef.current) return;

      setServer(serverResult.data as ServerRecord);
      setRequests((requestsResult.data ?? []) as JoinRequest[]);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;

      console.error("Unable to load join requests:", err);
      setError(getErrorMessage(err));
      setServer(null);
      setRequests([]);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [serverId]);

  useEffect(() => {
    void loadData();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadData]);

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

  async function handleAction(
    request: JoinRequest,
    action: "approve" | "reject",
  ) {
    if (!serverId || processingId) return;

    if (
      action === "reject" &&
      confirmReject?.request_id !== request.request_id
    ) {
      setConfirmReject(request);
      return;
    }

    setProcessingId(request.request_id);
    setActionError("");
    setConfirmReject(null);

    try {
      const functionName =
        action === "approve"
          ? "approve_server_join_request"
          : "reject_server_join_request";

      const { error: rpcError } = await supabase.rpc(functionName, {
        p_request_id: request.request_id,
      });

      if (rpcError) throw rpcError;

      await loadData();
    } catch (err) {
      console.error(`Unable to ${action} join request:`, err);
      setActionError(getErrorMessage(err));
    } finally {
      setProcessingId(null);
    }
  }

  return {
    serverId,
    server,
    requests,
    loading,
    error,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    processingId,
    actionError,
    confirmReject,
    setConfirmReject,
    loadData,
    filteredRequests,
    stats,
    handleAction,
  };
}
