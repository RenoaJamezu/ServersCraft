import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuth } from "../../../contexts/AuthContext";
import { supabase } from "../../../utils/supabase";
import { showError, showSuccess } from "../../../utils/toast";

import {
  getPaymentErrorMessage,
  type PaymentFilter,
  type PaymentRecord,
  type PlayerRecord,
  type ServerRecord,
} from "../utils/paymentHelpers";

type ServerPermission = {
  permission_key: string;
};

type PaymentsData = {
  server: ServerRecord;
  payments: PaymentRecord[];
  players: Record<string, PlayerRecord>;
  permissions: string[];
  isOwner: boolean;
};

export function usePayments() {
  const { serverId } = useParams<{ serverId: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [filter, setFilter] = useState<PaymentFilter>("pending");
  const [search, setSearch] = useState("");
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);

  const queryKey = ["payments", user?.id, serverId] as const;

  const {
    data,
    error: queryError,
    isPending,
    isFetching,
    refetch,
  } = useQuery({
    queryKey,
    enabled: Boolean(serverId && user?.id),
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<PaymentsData> => {
      if (!serverId || !user?.id) {
        throw new Error("Server not found.");
      }

      const { data: serverData, error: serverError } = await supabase
        .from("servers")
        .select("id, name, owner_user_id, currency_code")
        .eq("id", serverId)
        .maybeSingle();

      if (serverError) throw serverError;

      if (!serverData) {
        throw new Error(
          "This server could not be found or you don't have access.",
        );
      }

      const isOwner = serverData.owner_user_id === user.id;
      let permissions: string[] = [];

      if (!isOwner) {
        const { data: permissionData, error: permissionError } =
          await supabase.rpc("get_server_permissions", {
            p_server_id: serverId,
          });

        if (permissionError) throw permissionError;

        permissions = ((permissionData ?? []) as ServerPermission[]).map(
          (permission) => permission.permission_key,
        );

        if (!permissions.includes("payments.view")) {
          throw new Error(
            "Your staff role does not have permission to view payments.",
          );
        }
      }

      const { data: paymentData, error: paymentError } = await supabase
        .from("server_payments")
        .select(
          "id, server_id, player_id, amount, monthly_fee_snapshot, months_purchased, payment_method, payment_reference, status, rejection_reason, reviewed_by, reviewed_at, created_at, updated_at, receipt_path, description",
        )
        .eq("server_id", serverId)
        .order("created_at", { ascending: false });

      if (paymentError) throw paymentError;

      const records = (paymentData ?? []) as PaymentRecord[];
      const playerIds = [
        ...new Set(records.map((payment) => payment.player_id)),
      ];

      const playerMap: Record<string, PlayerRecord> = {};

      if (playerIds.length > 0) {
        const { data: playerData, error: playerError } = await supabase
          .from("players")
          .select("id, minecraft_username, discord_username")
          .eq("server_id", serverId)
          .in("id", playerIds);

        if (playerError) throw playerError;

        for (const player of (playerData ?? []) as PlayerRecord[]) {
          playerMap[player.id] = player;
        }
      }

      return {
        server: serverData as ServerRecord,
        payments: records,
        players: playerMap,
        permissions,
        isOwner,
      };
    },
  });

  const server = data?.server ?? null;
  const payments = data?.payments ?? [];
  const players = data?.players ?? {};

  const canViewPayments = Boolean(
    data?.isOwner || data?.permissions.includes("payments.view"),
  );

  const canApprove = Boolean(
    data?.isOwner || data?.permissions.includes("payments.approve"),
  );

  const canReject = Boolean(
    data?.isOwner || data?.permissions.includes("payments.reject"),
  );

  const canViewReceipt = canViewPayments;

  const loadPayments = useCallback(async () => {
    await refetch();
  }, [refetch]);

  useEffect(() => {
    if (!serverId || !user?.id) return;

    let active = true;

    const invalidatePayments = () => {
      if (active) {
        void queryClient.invalidateQueries({ queryKey });
      }
    };

    const channel = supabase
      .channel(`payments-page-${serverId}-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "server_payments",
          filter: `server_id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "players",
          filter: `server_id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "servers",
          filter: `id=eq.${serverId}`,
        },
        invalidatePayments,
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          console.error("Payments realtime subscription failed:", status);
        }
      });

    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [queryClient, serverId, user?.id]);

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

  useEffect(() => {
    setBusyPaymentId(null);
    setReceiptUrl("");
    setReceiptLoadingId(null);
    setError("");
  }, [serverId, user?.id]);

  const counts = useMemo(
    () => ({
      all: payments.length,
      pending: payments.filter((payment) => payment.status === "pending")
        .length,
      approved: payments.filter((payment) => payment.status === "approved")
        .length,
      rejected: payments.filter((payment) => payment.status === "rejected")
        .length,
    }),
    [payments],
  );

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return payments.filter((payment) => {
      if (filter !== "all" && payment.status !== filter) return false;

      if (!query) return true;

      const player = players[payment.player_id];

      return [
        player?.minecraft_username,
        player?.discord_username,
        payment.payment_method,
        payment.payment_reference,
        payment.description,
        payment.rejection_reason,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [payments, players, filter, search]);

  async function handleReview(
    payment: PaymentRecord,
    action: "approve" | "reject",
    rejectionReason?: string,
  ): Promise<boolean> {
    if (action === "approve" && !canApprove) {
      showError("Permission denied", "You cannot approve payments.");
      return false;
    }

    if (action === "reject" && !canReject) {
      showError("Permission denied", "You cannot reject payments.");
      return false;
    }

    const reason = rejectionReason?.trim();

    if (action === "reject") {
      if (!reason) {
        showError(
          "Rejection reason required",
          "Please provide a reason for rejecting this payment.",
        );
        return false;
      }

      if (reason.length > 500) {
        showError(
          "Rejection reason too long",
          "The rejection reason cannot exceed 500 characters.",
        );
        return false;
      }
    }

    setBusyPaymentId(payment.id);
    setError("");

    try {
      if (action === "approve") {
        const { error: reviewError } = await supabase.rpc(
          "approve_server_payment",
          {
            p_payment_id: payment.id,
          },
        );

        if (reviewError) throw reviewError;
      } else {
        const { error: reviewError } = await supabase.rpc(
          "reject_server_payment",
          {
            p_payment_id: payment.id,
            p_rejection_reason: reason,
          },
        );

        if (reviewError) throw reviewError;
      }

      await queryClient.invalidateQueries({ queryKey });

      showSuccess(
        action === "approve" ? "Payment approved" : "Payment rejected",
        action === "approve"
          ? "The player's membership payment status has been updated."
          : "The player will be notified of the rejection.",
      );

      return true;
    } catch (reviewError) {
      console.error("Unable to review payment:", reviewError);

      showError(
        action === "approve"
          ? "Unable to approve payment"
          : "Unable to reject payment",
        getPaymentErrorMessage(reviewError),
      );

      return false;
    } finally {
      setBusyPaymentId(null);
    }
  }

  async function handleViewReceipt(payment: PaymentRecord) {
    if (!canViewReceipt) {
      showError(
        "Permission denied",
        "You don't have permission to view payment receipts.",
      );
      return;
    }

    if (!payment.receipt_path) {
      showError(
        "No receipt available",
        "This payment has no receipt attached.",
      );
      return;
    }

    setReceiptUrl("");
    setReceiptLoadingId(payment.id);
    setError("");

    try {
      const { data: receiptData, error: receiptError } = await supabase.storage
        .from("payment-receipts")
        .createSignedUrl(payment.receipt_path, 60);

      if (receiptError) throw receiptError;

      setReceiptUrl(receiptData.signedUrl);
    } catch (receiptError) {
      console.error("Unable to open payment receipt:", receiptError);

      showError("Unable to open receipt", getPaymentErrorMessage(receiptError));
    } finally {
      setReceiptLoadingId(null);
    }
  }

  return {
    server,
    payments,
    players,
    filter,
    setFilter,
    search,
    setSearch,
    loading: Boolean(serverId && user?.id && isPending),
    refreshing: isFetching && !isPending,
    busyPaymentId,
    error: error || (queryError ? getPaymentErrorMessage(queryError) : ""),
    setError,
    receiptUrl,
    setReceiptUrl,
    receiptLoadingId,
    loadPayments,
    counts,
    filteredPayments,
    canViewPayments,
    canApprove,
    canReject,
    canViewReceipt,
    handleReview,
    handleViewReceipt,
  };
}
